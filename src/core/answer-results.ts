import type {IntentResult, TextIntentResult, ClarificationResult, FieldAddress, LocalAnswerResult} from '../contracts/public.js';
import type {EffectiveIntentSnapshot, FieldResult, JsonObject, JsonValue} from '../contracts/public.js';
import {INTENT_CONTRACT_VERSION} from '../contracts/public.js';
import {fail} from '../contracts/errors.js';
import {cloneJson, equalJson} from '../internal/json.js';
import {resolve} from '../internal/pointer.js';
import type {LocalScope, LocalScopeResult} from '../schema/settlement.js';
import {fieldIdentity, fieldPath, targetPointer, type AcceptedAnswer, type PreparedAnswers, type SnapshotIndex} from './bindings.js';
import {indexSnapshot} from './invariants.js';

export function localScopes(answers: PreparedAnswers, selected: (location: FieldAddress) => boolean): LocalScope[] {
  const scopes = new Map<string, LocalScope>();
  for (const answer of answers.answers) {
    const target = answer.binding.target;
    if (target.kind !== 'field' || answer.response.kind === 'decline') continue;
    const {container, intentId, field} = target.location;
    const owner = intentId === null ? undefined : answers.baseline?.nodes.get(intentId);
    if (container === 'facts' ? Boolean(answers.baseline?.nodes.size) : !owner) continue;
    const key = JSON.stringify([container, intentId]);
    const scope = scopes.get(key) ?? {container, intentId, before: container === 'facts' ? {} : owner![container], answers: []};
    scope.answers.push({field, eligible: selected(target.location), ...(answer.value === undefined ? {} : {value: answer.value})});
    scopes.set(key, scope);
  }
  return [...scopes.values()].sort((a, b) => {
    const left = JSON.stringify([a.container, a.intentId]), right = JSON.stringify([b.container, b.intentId]);
    return left < right ? -1 : left > right ? 1 : 0;
  });
}

export function receipt(answer: AcceptedAnswer, status?: ClarificationResult['status']): ClarificationResult {
  return {answerRef: answer.answerRef, status: status ?? (answer.response.kind === 'decline' ? 'declined'
    : answer.response.kind === 'choice' && answer.binding.target.kind !== 'field' ? 'resolved' : 'unresolved'),
    ...(answer.selectedOptionId === undefined ? {} : {selectedOptionId: answer.selectedOptionId})};
}

export const outputIndex = (effective: EffectiveIntentSnapshot) => indexSnapshot(effective, '/effective',
  () => fail('INTERNAL_PROCESSING_FAILED', 'output'), true);

/** A receipt can cite only the matching formal report and actual canonical value. */
export function fieldReceipt(result: IntentResult, index: SnapshotIndex, answer: AcceptedAnswer,
  expected: JsonValue, textAnswer = false,
): ClarificationResult {
  const target = answer.binding.target;
  if (target.kind !== 'field') return receipt(answer);
  const location = target.location;
  const top = fieldPath(location.field);
  const item = result.fieldResults.findIndex(report => fieldIdentity(report) === fieldIdentity(location) && report.path === top);
  const field = result.fieldResults[item];
  if (!field || field.trigger !== 'selection' || !['present', 'explicit_null'].includes(field.status)) return receipt(answer);
  const resolved = receipt(answer, 'resolved');
  // A text answer may address a nested diagnostic without creating a direct
  // structured write. Only complete top-level structured values get effects.
  const valuePointer = location.container === 'facts' ? '/turn/facts' + location.path : targetPointer(index, target);
  if (!valuePointer) return receipt(answer);
  const actual = resolve(result, valuePointer);
  if (!actual.found || !equalJson(actual.value, expected)) return receipt(answer);
  if (!textAnswer && location.path === top && !equalJson(answer.priorValue, actual.value)) {
    resolved.fieldEffect = {fieldResultPointer: '/fieldResults/' + item, valuePointer};
  }
  return resolved;
}

export function finishReceipts(result: TextIntentResult | LocalAnswerResult, receipts: ClarificationResult[]): void {
  result.turn.clarificationResults = receipts;
  if (result.effective.unresolved.length || receipts.some(item => item.status !== 'resolved')) {
    result.status = 'partial';
    if (result.effective.coverage === 'complete') result.effective.coverage = 'partial';
  }
  if (result.effective.coverage !== 'complete') result.status = 'partial';
}

export function localResult(baseline: EffectiveIntentSnapshot | undefined, checked: LocalScopeResult[], prepared: PreparedAnswers): LocalAnswerResult {
  const effective = baseline ? cloneJson(baseline) : {
    schemaVersion: INTENT_CONTRACT_VERSION, scope: 'current_request' as const, coverage: 'unavailable' as const,
    intents: [], constraints: [], relations: [], unresolved: [],
  };
  const index = outputIndex(effective);
  const result: LocalAnswerResult = {schemaVersion: INTENT_CONTRACT_VERSION, status: effective.coverage === 'complete' ? 'complete' : 'partial',
    effective, turn: {kind: 'answer', changes: [], intentIds: [], facts: {}, clarificationResults: []}, fieldResults: [], issues: [], inferences: []};
  for (const scope of checked) {
    const {container, intentId} = scope;
    if (container === 'facts') result.turn.facts = scope.values;
    else {
      const owner = index.nodes.get(intentId!);
      if (!owner) return fail('INTERNAL_PROCESSING_FAILED', 'output');
      owner[container] = scope.values;
    }
    for (const check of scope.fields) {
      const {field, status} = check, path = fieldPath(field);
      const report: FieldResult = {container, intentId, field, path, status, trigger: status === 'invalidated' ? 'invalidation' : 'selection'};
      switch (status) {
        case 'present': break;
        case 'explicit_null': report.explanation = 'The declaration permits the explicit null.'; break;
        case 'invalidated': report.explanation = 'The committed answer invalidated this prior field under its declared rules.'; break;
        case 'invalid': report.explanation = 'The submitted value did not satisfy the declared rules.'; break;
        case 'unknown': report.explanation = check.held ? 'The related answers could not be committed together.' : 'The answer has no verified value or applicable field proof.'; break;
      }
      result.fieldResults.push(report);
      if (status === 'invalid' || status === 'unknown' || status === 'invalidated') {
        const code = status === 'invalid' ? 'FIELD_VALUE_INVALID' : status === 'invalidated' ? 'FIELD_INVALIDATED'
          : check.held ? 'ANSWER_NOT_APPLIED' : 'FIELD_VALIDATION_UNDETERMINED';
        result.issues.push({id: 'answer-field-' + result.issues.length, code, category: 'data', message: report.explanation!, field, path, container,
          ...(intentId === null ? {} : {intentId})});
        result.status = 'partial';
      }
    }
  }
  const receipts = prepared.answers.map(answer => answer.binding.target.kind === 'field' && answer.value !== undefined
    ? fieldReceipt(result, index, answer, answer.value) : receipt(answer));
  result.turn.intentIds = [...new Set(result.fieldResults.flatMap(field => field.intentId === null ? [] : [field.intentId]))];
  finishReceipts(result, receipts);
  return result;
}
