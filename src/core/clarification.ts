import {fail, isAnswerableIssueCode, violation} from '../contracts/errors.js';
import type {BindingRef, BoundIntentIssue, BoundIntentResult, ClarificationDraft, ClarificationIssueDraft, ClarificationTarget, Owner, VerifiedBinding} from '../contracts/clarification.js';
import type {FieldResult, IntentConstraint, IntentIssue, IntentReference, StructuredIntent} from '../contracts/public.js';
import {equalJson} from '../internal/json.js';
import {escapeToken, resolve} from '../internal/pointer.js';
import type {CheckedIssue} from '../model/candidate.js';

type Selection = {issue: IntentIssue; questionOffset: number};
type Question = NonNullable<IntentIssue['questions']>[number];
type FrozenQuestion = {selected: Question; ids: ReadonlyMap<string, string>; duplicates: Set<Question>};
type Objects = {
  nodes: ReadonlyMap<string, StructuredIntent>;
  constraint: (key: string) => IntentConstraint | undefined;
  reference: (ownerKey: string, key: string) => IntentReference | undefined;
};

const bindingKey = (binding: BindingRef) => JSON.stringify([binding.scopeRef, binding.ref, binding.revision]);
const fieldKey = ({container, intentId, field, path}: Pick<FieldResult, 'container' | 'intentId' | 'field' | 'path'>) => JSON.stringify([container, intentId, field, path]);

function targetKey(target: ClarificationTarget, binding: BindingRef | undefined): string | undefined {
  switch (target.kind) {
    case 'field': return 'field:' + fieldKey(target.location);
    case 'reference': return JSON.stringify([target.kind, target.intentId, target.referenceId]);
    case 'facet': return JSON.stringify([target.kind, target.intentId, target.facet]);
    case 'constraint': return JSON.stringify([target.kind, target.constraintId]);
    case 'proposedValue':
    case 'supplied': return binding && 'binding:' + bindingKey(binding);
  }
}

type Known = {found: boolean; value?: unknown};
function locateTarget(
  claim: ClarificationIssueDraft, result: BoundIntentResult, objects: Objects, reports: ReadonlyMap<string, FieldResult>,
  binding: VerifiedBinding | undefined, base: string,
): {target: ClarificationTarget; known?: Known} {
  const path = base + '/clarification';
  const proposed = claim.clarification!.target;
  const owner = claim.ownerKey === null ? undefined : objects.nodes.get(claim.ownerKey);
  if (claim.ownerKey !== null && !owner) violation(base + '/ownerKey', 'REFERENCE_NOT_FOUND');
  const requireOwner = () => owner ?? violation(path + '/target', 'FIELD_OWNERSHIP');
  const constraintForOwner = (key: string, at: string) => {
    const constraint = objects.constraint(key) ?? violation(at, 'REFERENCE_NOT_FOUND');
    if ((constraint.scope.type === 'global' ? undefined : constraint.scope.intentId) !== owner?.id) violation(at, 'FIELD_OWNERSHIP');
    return constraint;
  };
  switch (proposed.kind) {
    case 'field': {
      const projection = claim.fieldTarget!;
      const location = {...projection, intentId: owner?.id ?? null};
      const top = reports.get(fieldKey({...location, path: '/' + escapeToken(location.field)}));
      if (!top || top.trigger !== 'selection') violation(path + '/target', 'FIELD_OWNERSHIP');
      const known = resolve(location.container === 'facts' ? result.turn.facts : requireOwner()[location.container], location.path);
      if (known.found || !['not_provided', 'invalid'].includes(top.status)) violation(path + '/target', 'SEMANTIC_INVARIANT');
      if (claim.code === 'FIELD_REQUIRED_MISSING' && top.status !== 'not_provided') violation(path + '/target', 'SEMANTIC_INVARIANT');
      return {target: {kind: 'field', location}, known};
    }
    case 'reference': {
      const node = requireOwner();
      const ref = objects.reference(claim.ownerKey!, proposed.referenceKey) ?? violation(path + '/target/referenceKey', 'REFERENCE_NOT_FOUND');
      return {target: {kind: 'reference', intentId: node.id, referenceId: ref.id}, known: {found: ref.resolved, value: ref.ref}};
    }
    case 'facet': {
      const node = requireOwner(), value = node[proposed.facet];
      return {target: {kind: 'facet', intentId: node.id, facet: proposed.facet}, known: {found: value !== null, value}};
    }
    case 'constraint': {
      const constraint = constraintForOwner(proposed.constraintKey, path + '/target/constraintKey');
      if (claim.category !== 'ambiguity' && claim.category !== 'conflict') violation(path + '/target', 'SEMANTIC_INVARIANT');
      return {target: {kind: 'constraint', constraintId: constraint.id}};
    }
    case 'proposedValue': {
      const draftOwner = proposed.owner;
      let targetOwner: Owner;
      if (draftOwner.kind === 'root') {
        if (owner) violation(path + '/target/owner', 'FIELD_OWNERSHIP');
        targetOwner = {kind: 'root'};
      } else if (draftOwner.kind === 'constraint') {
        targetOwner = {kind: 'constraint', id: constraintForOwner(draftOwner.constraintKey, path + '/target/owner/constraintKey').id};
      } else targetOwner = {kind: 'intent', id: requireOwner().id};
      return {target: {kind: 'proposedValue', owner: targetOwner, label: proposed.label}};
    }
    case 'supplied': {
      if (binding?.target.kind !== 'supplied') violation(path + '/binding', 'SEMANTIC_INVARIANT');
      return {target: binding.target};
    }
  }
}

export function attachClarifications(
  result: BoundIntentResult, draft: ClarificationDraft, selections: ReadonlyMap<string, Selection>, objects: Objects,
  fieldIssues: CheckedIssue[], bindings: readonly VerifiedBinding[],
): void {
  const byBinding = new Map(bindings.map(binding => [bindingKey(binding.binding), binding]));
  const formal = new Set(fieldIssues.flatMap(issue => issue.answerableProof ? issue.modelKeys ?? [] : []));
  const reports = new Map(result.fieldResults.map(report => [fieldKey(report), report]));
  const issues = new Map(result.issues.map(issue => [issue.id, issue]));
  const seen = new Map<string, {signature: unknown; issue: BoundIntentIssue}>();
  const frozenQuestions = new Map<BoundIntentIssue, FrozenQuestion>();
  for (const [index, claim] of draft.issues.entries()) {
    const base = '/issues/' + index;
    const questions = new Map<string, number>();
    for (const [questionIndex, question] of claim.questions.entries()) {
      if (questions.has(question.key)) violation(base + '/questions/' + questionIndex + '/key', 'DUPLICATE_ID');
      questions.set(question.key, questionIndex);
    }
    const proposed = claim.clarification;
    if (!proposed) continue;
    const path = base + '/clarification';
    if (claim.category === 'context' || !isAnswerableIssueCode(claim.code)) violation(path + '/target', 'SEMANTIC_INVARIANT');
    if (!claim.sources.some(ref => ref.root === 'input' || ref.root === 'context' || ref.root === 'baseline')) violation(base + '/sources', 'SOURCE_INVALID');
    if (proposed.target.kind === 'field' ? claim.fieldTarget === null || claim.category !== 'data' : claim.fieldTarget !== null || claim.category === 'data') violation(path + '/target', 'FIELD_OWNERSHIP');

    const binding = proposed.binding && byBinding.get(bindingKey(proposed.binding));
    if (proposed.binding && !binding) violation(path + '/binding', 'REFERENCE_NOT_FOUND');
    if (binding && (binding.state !== 'pending' || binding.issue.category !== claim.category || binding.issue.code !== claim.code)) violation(path + '/binding', 'SEMANTIC_INVARIANT');
    const {target, known} = locateTarget(claim, result, objects, reports, binding, base);
    if (binding && !equalJson(binding.target, target)) violation(path + '/binding', 'SEMANTIC_INVARIANT');
    const declaredKnown = binding?.knownValue;
    if (declaredKnown !== undefined && known?.found && !equalJson(known.value, declaredKnown)) violation(path + '/binding', 'SEMANTIC_INVARIANT');
    const missing = claim.category === 'missing' || claim.code === 'FIELD_REQUIRED_MISSING' || claim.code === 'INTENT_INFORMATION_MISSING';
    if (missing && (known?.found || declaredKnown !== undefined)) violation(path + (declaredKnown !== undefined ? '/binding' : '/target'), 'SEMANTIC_INVARIANT');

    const localIndex = questions.get(proposed.questionKey) ?? violation(path + '/questionKey', 'REFERENCE_NOT_FOUND');
    const local = claim.questions[localIndex]!;
    const questionPath = base + '/questions/' + localIndex;
    if (!local.question.trim()) violation(questionPath + '/question', 'MISSING_REQUIRED');
    const optionKeys = new Set<string>();
    for (const [optionIndex, key] of local.optionKeys.entries()) {
      if (optionKeys.has(key)) violation(questionPath + '/optionKeys/' + optionIndex, 'DUPLICATE_ID');
      if (!key.trim()) violation(questionPath + '/optionKeys/' + optionIndex, 'MISSING_REQUIRED');
      optionKeys.add(key);
    }
    const form = binding?.answerForm;
    if (form?.kind === 'open' && local.optionKeys.length || form?.kind === 'choice' && (
      local.optionKeys.length !== form.options.length || form.options.some((option, i) => option.id !== local.optionKeys[i] ||
        claim.candidates.find(candidate => candidate.key === option.id)?.description !== option.description))) {
      violation(questionPath + '/optionKeys', 'SEMANTIC_INVARIANT');
    }
    const {issue: original, questionOffset} = selections.get(claim.key)!;
    const issue: BoundIntentIssue = issues.get(original.id)!;
    const questionIndex = questionOffset + localIndex;
    const options = new Map((original.candidates ?? []).map(option => [option.id, option]));
    const projected = original.questions![localIndex]!;
    if (issue.questions?.[questionIndex] !== projected) fail('INTERNAL_PROCESSING_FAILED', 'output');
    const selected = (projected.optionIds ?? []).map(id => options.get(id)!);
    if (selected.some(option => !option.description.trim())) violation(questionPath + '/optionKeys', 'MISSING_REQUIRED');
    const basis = formal.has(claim.key) && target.kind === 'field' ? 'formal' : binding?.origin === 'declared' ? 'declared' : 'proposed';
    const identity = targetKey(target, proposed.binding);
    if (identity !== undefined) {
      // Option IDs are local to the source issue and may have been regenerated.
      // Compare the actual ordered choices, reason and evidence before coalescing.
      const signature = {target, binding: proposed.binding ?? null, basis, question: local.question, code: issue.code,
        category: issue.category, intentId: original.intentId, message: original.message, sources: original.sourceRefs ?? [],
        options: selected.map(({id: _id, ...option}) => option)};
      const previous = seen.get(identity);
      if (previous !== undefined) {
        if (!equalJson(previous.signature, signature)) violation(path + '/target', 'SEMANTIC_INVARIANT');
        if (previous.issue === issue) frozenQuestions.get(issue)?.duplicates.add(projected);
        continue;
      }
      seen.set(identity, {signature, issue});
    }
    if (issue.clarification) violation(path + '/target', 'SEMANTIC_INVARIANT');
    issue.clarification = target.kind === 'supplied'
      ? {target, basis, questionIndex, binding: binding!.binding}
      : {target, basis, questionIndex, ...(binding ? {binding: binding.binding} : {})};
    if (form?.kind === 'choice') frozenQuestions.set(issue, {
      selected: projected, ids: new Map(selected.map((option, i) => [option.id, form.options[i]!.id])), duplicates: new Set(),
    });
  }
  for (const [issue, {selected, ids, duplicates}] of frozenQuestions) {
    // Options stay scoped to their original question while equivalence is
    // checked. Publish frozen IDs only for the selected canonical question.
    const discarded = new Set([...duplicates].flatMap(q => q.optionIds ?? []));
    issue.questions = issue.questions!.filter(q => !duplicates.has(q));
    const stillUsed = new Set(issue.questions.flatMap(q => q.optionIds ?? []));
    const candidates = issue.candidates!.filter(option => !discarded.has(option.id) || stillUsed.has(option.id));
    for (const option of candidates) option.id = ids.get(option.id) ?? option.id;
    for (const q of issue.questions) if (q.optionIds) q.optionIds = q.optionIds.map(id => ids.get(id) ?? id);
    issue.candidates = candidates;
    if (duplicates.size && issue.sourceRefs) {
      issue.sourceRefs = [...new Map(issue.sourceRefs.map(ref => [JSON.stringify([ref.root, ref.pointer, ref.quote]), ref])).values()];
    }
    issue.clarification!.questionIndex = issue.questions.indexOf(selected);
  }
}
