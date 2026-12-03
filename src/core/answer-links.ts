import type {AnswerFieldEvidence, AnswerForm, BindingRef, BoundDraft, BoundIntentResult, BoundTextResult} from '../contracts/clarification.js';
import type {EffectiveIntentSnapshot, JsonValue} from '../contracts/public.js';
import {IntentError, violation} from '../contracts/errors.js';
import {decodeJson, equalJson} from '../internal/json.js';
import {resolve} from '../internal/pointer.js';
import {sourceValue} from '../internal/source.js';
import {fieldReceipt, finishReceipts, outputIndex, receipt} from './answer-results.js';
import {fieldIdentity, fieldPath, targetPointer, type AcceptedAnswer, type PreparedAnswers} from './bindings.js';

type ChoiceOption = Extract<AnswerForm, {kind: 'choice'}>['options'][number];
type Link = {field?: AnswerFieldEvidence; interpreted?: true; option?: ChoiceOption; observationValue?: JsonValue};
const sameBinding = (a: BindingRef, b: BindingRef) => a.scopeRef === b.scopeRef && a.ref === b.ref && a.revision === b.revision;

export function linkAnswers(draft: BoundDraft, prepared: PreparedAnswers, materials: Record<string, unknown>,
  selected: (field: {container: string; field: string}) => boolean, maxDepth: number,
): Map<AcceptedAnswer, Link> {
  const links = new Map<AcceptedAnswer, Link>();
  const byRef = new Map(prepared.answers.map(answer => [answer.answerRef.ref, answer]));
  const owners = new Map(draft.nodes.map(node => [node.key, node]));
  const ownerAt = new Map([...prepared.baseline?.nodePaths ?? []].map(([id, path]) => [path, id]));
  const typedOwners = new Map(draft.nodes.flatMap(node => {
    const id = node.priorRef?.root === 'baseline' ? ownerAt.get('/baseline' + node.priorRef.pointer) : undefined;
    return id === undefined ? [] : [[node.key, id]];
  }));
  const observations = new Map(draft.observations.map((obs, index) => [JSON.stringify([obs.container, obs.ownerKey, obs.field]), {obs, index}]));
  const observedValues = new Map<number, JsonValue>();
  const observedValue = (index: number, value: string | null): JsonValue => {
    if (observedValues.has(index)) return observedValues.get(index)!;
    if (value === null) return violation('/observations/' + index, 'SOURCE_INVALID');
    try {
      const parsed = decodeJson(value, maxDepth);
      observedValues.set(index, parsed);
      return parsed;
    } catch (cause) {if (cause instanceof IntentError) throw cause; return violation('/observations/' + index + '/valueJson', 'STRUCTURE');}
  };
  // Even without an explicit answer link, an observation of an independently
  // received structured answer must agree with its exact bound value.
  const values = new Map(prepared.answers.flatMap(({binding, value}) =>
    binding.target.kind === 'field' && value !== undefined ? [[fieldIdentity(binding.target.location), value] as const] : []));
  for (const [index, obs] of draft.observations.entries()) {
    const id = obs.ownerKey === null ? null : typedOwners.get(obs.ownerKey);
    if (id === undefined || (id === null && (obs.container !== 'facts' || draft.nodes.length))) continue;
    const key = fieldIdentity({...obs, intentId: id});
    const value = values.get(key);
    if (value === undefined) continue;
    if (obs.withdrawn || ['absent', 'not_applicable'].includes(obs.presence)) violation('/observations/' + index, 'SEMANTIC_INVARIANT');
    if (obs.presence === 'known' && !equalJson(observedValue(index, obs.valueJson), value)) violation('/observations/' + index + '/valueJson', 'SEMANTIC_INVARIANT');
  }
  for (const [i, claim] of (draft.answers ?? []).entries()) {
    const path = '/answers/' + i;
    const answer = byRef.get(claim.answerRef.ref);
    if (!answer || !sameBinding(answer.answerRef, claim.answerRef)) return violation(path + '/answerRef', 'REFERENCE_NOT_FOUND');
    if (links.has(answer)) violation(path + '/answerRef', 'DUPLICATE_ID');
    if (answer.response.kind === 'decline') violation(path + '/answerRef', 'SEMANTIC_INVARIANT');
    const link: Link = {};
    const target = answer.binding.target;
    if (claim.interpretation) {
      const where = path + '/interpretation';
      if (answer.response.kind !== 'input') violation(where, 'SEMANTIC_INVARIANT');
      if (!claim.interpretation.sources.some(ref => ref.root === 'input')) violation(where + '/sources', 'SOURCE_INVALID');
      claim.interpretation.sources.forEach((ref, j) => sourceValue(ref, materials, where + '/sources/' + j));
      const {optionId} = claim.interpretation, form = answer.binding.answerForm;
      if (form.kind === 'choice') {
        link.option = form.options.find(option => option.id === optionId) ?? violation(where + '/optionId', 'REFERENCE_NOT_FOUND');
      } else if (optionId !== undefined) violation(where + '/optionId', 'SEMANTIC_INVARIANT');
      link.interpreted = true;
    } else if (answer.response.kind === 'input') violation(path + '/interpretation', 'MISSING_REQUIRED');

    if (target.kind === 'field' && claim.field) {
      const where = path + '/field', {location} = target;
      const field = claim.field, owner = field.ownerKey === null ? undefined : owners.get(field.ownerKey);
      if (location.container !== field.container) violation(where + '/container', 'FIELD_OWNERSHIP');
      if (location.field !== field.field) violation(where + '/field', 'FIELD_OWNERSHIP');
      const prior = location.intentId === null ? undefined : prepared.baseline?.nodePaths.get(location.intentId);
      if (location.container === 'facts' ? field.ownerKey !== null || draft.nodes.length > 0
        : !prior || owner?.priorRef?.root !== 'baseline' || '/baseline' + owner.priorRef.pointer !== prior) violation(where + '/ownerKey', 'FIELD_OWNERSHIP');
      const observation = observations.get(JSON.stringify([field.container, field.ownerKey, field.field]));
      if (link.option && observation && (observation.obs.withdrawn || ['absent', 'not_applicable'].includes(observation.obs.presence))) {
        violation('/observations/' + observation.index, 'SEMANTIC_INVARIANT');
      }
      if (link.interpreted && observation?.obs.presence === 'known') {
        const observed = resolve(observedValue(observation.index, observation.obs.valueJson), location.path.slice(fieldPath(location.field).length));
        // The object can establish a sibling update while omitting the answer leaf.
        if (observed.found && link.option && (link.option.value === undefined || !equalJson(link.option.value, observed.value))) {
          violation('/observations/' + observation.index + '/valueJson', 'SEMANTIC_INVARIANT');
        }
        if (selected(field) && observed.found && observation.obs.sources.some(ref => ref.root === 'input')) link.observationValue = observed.value as JsonValue;
      }
      if (selected(field) && answer.value !== undefined) link.field = {...field, answerRef: answer.answerRef, value: answer.value};
    } else if (claim.field || target.kind === 'field') violation(path + '/field', 'FIELD_OWNERSHIP');
    links.set(answer, link);
  }
  return links;
}

export function textResult(result: BoundIntentResult, prepared: PreparedAnswers, links: ReadonlyMap<AcceptedAnswer, Link>, baseline?: EffectiveIntentSnapshot): BoundTextResult {
  const output: BoundTextResult = {...result, turn: {...result.turn, clarificationResults: []}};
  const index = outputIndex(result.effective);
  const receipts = prepared.answers.map(answer => {
    const link = links.get(answer), target = answer.binding.target;
    if (!link) return receipt(answer);
    const option = link.option?.id;
    const selected = option === undefined ? answer : {...answer, selectedOptionId: option};
    if (target.kind === 'field') {
      if (link.field) return fieldReceipt(output, index, selected, link.field.value);
      if (!link.interpreted || link.observationValue === undefined) return receipt(selected);
      return fieldReceipt(output, index, selected, link.observationValue, true);
    }
    if (!link.interpreted) return receipt(selected);
    const pointer = targetPointer(index, target);
    const exists = target.kind === 'facet' ? !!pointer && (option !== undefined || resolve(output, pointer).value != null)
      : target.kind === 'reference' ? !!pointer && (option !== undefined || index.nodes.get(target.intentId)?.references.some(ref => ref.id === target.referenceId && ref.resolved))
      : target.kind === 'constraint' ? index.constraints.has(target.constraintId)
      : target.kind === 'proposedValue' && target.owner.kind !== 'root' ? (target.owner.kind === 'intent' ? index.nodes : index.constraints).has(target.owner.id) : true;
    return receipt(selected, exists ? 'resolved' : 'unresolved');
  });
  for (const [i, issue] of result.issues.entries()) {
    const binding = issue.clarification?.binding;
    if (binding && (issue.category === 'missing' || ['FIELD_REQUIRED_MISSING', 'INTENT_INFORMATION_MISSING'].includes(issue.code)) &&
      receipts.some(item => item.status === 'resolved' && sameBinding(binding, item.answerRef))) violation('/issues/' + i + '/clarification/binding', 'SEMANTIC_INVARIANT');
  }
  if (baseline && prepared.answers.length && output.effective.scope === 'provided_materials') {
    // Prior unresolved strings have no binding identity. A receipt alone
    // cannot prove that any one of them was the question just answered.
    output.effective.unresolved = [...new Set([...baseline.unresolved, ...output.effective.unresolved])];
    if (output.effective.coverage === 'complete' && baseline.coverage !== 'complete') output.effective.coverage = baseline.coverage;
  }
  finishReceipts(output, receipts);
  return output;
}
