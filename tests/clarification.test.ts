import test from 'node:test';
import assert from 'node:assert/strict';
import {Intent, IntentError, type IntentConfig, type IntentParseRequest, type ModelRequest} from '../src/index.js';
import {intentAccess} from '../src/core/access.js';
import {ContractValidator} from '../src/internal/contracts.js';
import {BASELINE_SCHEMA, CANDIDATE_SCHEMA, INTENT_RESULT_SCHEMA} from '../src/contracts/generated.js';
import {CLARIFICATION_CANDIDATE_SCHEMA, CLARIFICATION_RESULT_SCHEMA} from '../src/contracts/clarification-schema.js';
import type {BindingRef, BoundIntentIssue, ClarificationDraft, ClarificationIssueDraft, VerifiedBinding} from '../src/contracts/clarification.js';
import {draft, observation, retain, src} from './helpers.js';
import type {JsonObject} from '../src/index.js';

type Claim = NonNullable<ClarificationIssueDraft['clarification']>;
const input = 'Use the terms and details provided in this request';
const contextRoot = {root: 'context', pointer: ''} as const;
const tuple: BindingRef = {scopeRef: 'request/42', ref: 'question-7', revision: 2};
const proposed = (label = 'Arrival date', owner: 'intent' | 'root' = 'intent'): Claim['target'] => ({kind: 'proposedValue', owner: {kind: owner}, label});
const candidate = (...issues: ClarificationIssueDraft[]): ClarificationDraft => ({...draft(), issues});
const choice = (key: string, description: string) => ({key, description, intentKey: null, sources: [src]});
const question = (key: string, text = 'What date will you arrive?', optionKeys: string[] = []) => ({key, question: text, optionKeys});

function issue(key: string, target?: Claim['target'], overrides: Partial<ClarificationIssueDraft> = {}): ClarificationIssueDraft {
  return {
    key, ownerKey: 'a', fieldTarget: null, code: 'INTENT_INFORMATION_MISSING', category: 'missing', message: 'Arrival date is needed.',
    sources: [src], candidates: [], questions: [question('answer')],
    ...(target ? {clarification: {questionKey: 'answer', target} as Claim} : {}), ...overrides,
  };
}

function field(key: string, name: string, code = 'FIELD_REQUIRED_MISSING', overrides: Partial<ClarificationIssueDraft> = {}) {
  return issue(key, {kind: 'field'}, {category: 'data', code, message: 'Check the supplied field.',
    fieldTarget: {container: 'inputs', field: name, path: '/' + name}, ...overrides});
}

function model(value: () => unknown, inspect?: (request: ModelRequest) => void): IntentConfig['executor'] {
  return {id: 'clarification-fixture', async generate(request) {inspect?.(request); return {outcome: 'complete', text: JSON.stringify(value())};}};
}

async function run(value: unknown, config: IntentConfig = {}, request: IntentParseRequest = {input}, bindings: readonly VerifiedBinding[] = []) {
  const intent = new Intent({...config, executor: model(() => value)!});
  try {return await intentAccess.get(intent)!.parseClarification(request, bindings);} finally {await intent.dispose();}
}

const at = (path: string, rule?: string) => (error: unknown) => {
  assert(error instanceof IntentError);
  assert.equal(error.code, 'MODEL_OUTPUT_INVALID');
  assert.equal(error.stage, 'validation');
  assert.equal(error.details?.violations?.[0]?.path, path);
  if (rule) assert.equal(error.details?.violations?.[0]?.rule, rule);
  return true;
};
const formalOnly = (issues: BoundIntentIssue[]) => issues.flatMap(item => item.clarification ? [item.clarification] : []);
const schema = {type: 'object' as const, properties: {amount: {type: 'number' as const, minimum: 1}}, required: ['amount']};
const fieldRequest = {input, fields: ['amount']};

test('C01 unbound questions and mixed diagnostics retain coverage and unresolved messages', async () => {
  const result = await run(candidate(
    issue('generic', undefined, {questions: [question('explain', 'Could you clarify?'), question('notes', 'Any other details?')]}),
    issue('history', undefined, {ownerKey: null, category: 'context', code: 'CONTEXT_INCOMPLETE', message: 'Prior document missing.'}),
  ));
  assert.equal(result.status, 'partial');
  assert.equal(result.effective.coverage, 'partial');
  assert.deepEqual(result.effective.unresolved, ['Arrival date is needed.', 'Prior document missing.']);
  assert.deepEqual(result.issues[0]!.questions, [{question: 'Could you clarify?'}, {question: 'Any other details?'}]);
  assert.deepEqual(formalOnly(result.issues), []);
});

test('C02 and C08 open implicit prerequisites and same-label root facts work without a declaration', async () => {
  const travel = await run(candidate(issue('arrival', proposed())), {}, {input: 'Please book a hotel for my visit.'});
  const owner = travel.effective.intents[0]!.id;
  assert.deepEqual(travel.issues[0]!.clarification, {basis: 'proposed', questionIndex: 0,
    target: {kind: 'proposedValue', owner: {kind: 'intent', id: owner}, label: 'Arrival date'}});
  assert.deepEqual(travel.issues[0]!.questions, [{question: 'What date will you arrive?'}]);
  assert.deepEqual(travel.effective.intents[0]!.inputs, {});
  const facts = {...draft([]), kind: 'statement', issues: [
    issue('retail', proposed('Refund deadline', 'root'), {ownerKey: null, questions: [question('answer', 'What is the retail refund deadline?')]}),
    issue('wholesale', proposed('Refund deadline', 'root'), {ownerKey: null, questions: [question('answer', 'What is the wholesale refund deadline?')]}),
  ]} satisfies ClarificationDraft;
  const result = await run(facts, {}, {input: 'Retail and wholesale refunds each have a deadline, to be supplied.'});
  assert.deepEqual(result.effective.intents, []);
  assert.deepEqual(result.effective.constraints, []);
  assert.deepEqual(result.turn.facts, {});
  assert.deepEqual(formalOnly(result.issues).map(item => item.target), Array(2).fill({kind: 'proposedValue', owner: {kind: 'root'}, label: 'Refund deadline'}));
  assert.equal(new Set(result.issues.map(item => item.id)).size, 2);
});

test('C03 and C05 target identities are current, owner-local and nullable where applicable', async () => {
  const value = {...draft(['a', 'b']), issues: [issue('r', {kind: 'reference', referenceKey: 'customer'}), issue('f', {kind: 'facet', facet: 'target'}, {ownerKey: 'b'})]};
  value.nodes[1]!.target = null;
  value.references = ['a', 'b'].map(ownerKey => ({key: 'customer', ownerKey, priorRef: null, kind: 'entity', intentKey: null, entityRef: null, resolved: false, description: null, sources: [src]}));
  const result = await run(value);
  const [a, b] = result.effective.intents;
  assert.deepEqual(result.issues[0]!.clarification!.target, {kind: 'reference', intentId: a!.id, referenceId: a!.references[0]!.id});
  assert.deepEqual(result.issues[1]!.clarification!.target, {kind: 'facet', intentId: b!.id, facet: 'target'});
  assert.deepEqual(formalOnly(result.issues).map(bound => bound.basis), ['proposed', 'proposed']);
  value.references.shift();
  await assert.rejects(run(value), at('/issues/0/clarification/target/referenceKey', 'REFERENCE_NOT_FOUND'));
  value.issues[0]!.ownerKey = 'absent';
  await assert.rejects(run(value), at('/issues/0/ownerKey', 'REFERENCE_NOT_FOUND'));
  value.issues[0]!.ownerKey = 'b';
  value.references[0]!.resolved = true;
  value.references[0]!.entityRef = 'customer-from-fixture';
  await assert.rejects(run(value), at('/issues/0/clarification/target', 'SEMANTIC_INVARIANT'));
  value.issues.shift();
  value.nodes[1]!.target = 'Known request object';
  await assert.rejects(run(value), at('/issues/0/clarification/target', 'SEMANTIC_INVARIANT'));
  value.issues[0]!.category = 'ambiguity';
  value.issues[0]!.code = 'AMBIGUOUS_REFERENCE';
  assert.equal((await run(value)).issues[0]!.clarification!.basis, 'proposed');
});

test('C03 and C06 scoped constraint conflicts select real options and can also be open', async () => {
  const clarification = issue('constraint', {kind: 'constraint', constraintKey: 'window'}, {category: 'conflict', code: 'CONSTRAINT_CONFLICT',
    candidates: [choice('one', 'Morning delivery'), choice('two', 'Afternoon delivery')], questions: [question('answer', 'Which time window applies?', ['two', 'one'])]});
  const value = {...draft(['a', 'b']), issues: [clarification]};
  value.constraints = [{key: 'window', priorRef: null, ownerKey: 'a', scope: 'intent', referenceKey: null, kind: 'requirement', text: 'Delivery must be both in the morning and in the afternoon.', expressionJson: null, sources: [src]}];
  const result = await run(value);
  const first = result.issues[0]!;
  assert.deepEqual(first.clarification, {basis: 'proposed', questionIndex: 0,
    target: {kind: 'constraint', constraintId: result.effective.intents[0]!.constraints[0]!.id}});
  assert.deepEqual(first.questions![0]!.optionIds, ['two', 'one']);
  clarification.questions[0]!.optionKeys = [];
  assert.equal((await run(value)).issues[0]!.questions![0]!.optionIds, undefined);
  clarification.ownerKey = 'b';
  await assert.rejects(run(value), at('/issues/0/clarification/target/constraintKey', 'FIELD_OWNERSHIP'));
  clarification.ownerKey = 'a'; value.constraints.length = 0;
  await assert.rejects(run(value), at('/issues/0/clarification/target/constraintKey', 'REFERENCE_NOT_FOUND'));
});

test('C03 rejects declaring a root proposal for an intent-owned issue and a field target with no diagnostic location', async () => {
  await assert.rejects(run(candidate(issue('root', proposed('Arrival date', 'root')))), at('/issues/0/clarification/target/owner', 'FIELD_OWNERSHIP'));
  await assert.rejects(run(candidate(issue('field', {kind: 'field'}))), at('/issues/0/clarification/target', 'FIELD_OWNERSHIP'));
  await assert.rejects(run(candidate(field('dangling', 'amount', undefined, {ownerKey: 'absent'})), {schema}, fieldRequest), at('/issues/0', 'FIELD_OWNERSHIP'));
  const missingSource = issue('no-source', proposed(), {sources: []});
  await assert.rejects(run(candidate(missingSource)), at('/issues/0/sources', 'SOURCE_INVALID'));
  await assert.rejects(run(candidate(issue('history', proposed(), {category: 'context', code: 'CONTEXT_INCOMPLETE'}))), at('/issues/0/clarification/target', 'SEMANTIC_INVARIANT'));
});

test('C04 selected missing required fields use the exact Worker alias, including facts and extensions', async () => {
  for (const container of ['inputs', 'facts', 'extensions'] as const) {
    const value = {...draft(container === 'facts' ? [] : ['a']), issues: [field('missing', 'amount', undefined,
      {ownerKey: container === 'facts' ? null : 'a', fieldTarget: {container, field: 'amount', path: '/amount'}})]};
    const result = container === 'extensions'
      ? await run(value, {extensionSchema: schema}, {input, output: {extensions: true}})
      : await run(value, {schema}, fieldRequest);
    const intentId = result.effective.intents[0]?.id ?? null;
    assert.deepEqual(result.fieldResults.map(item => [item.container, item.path, item.status]), [[container, '/amount', 'not_provided']]);
    assert.deepEqual(result.issues[0]!.clarification, {basis: 'formal', questionIndex: 0,
      target: {kind: 'field', location: {container, intentId, field: 'amount', path: '/amount'}}});
    assert.equal(result.issues[0]!.id, 'field-0');
  }
});

test('C04 field proof cannot be manufactured from a code, a declaration, a mismatched path or applicability', async () => {
  const value = candidate(field('missing', 'amount'));
  const optional = {type: 'object' as const, properties: {amount: {type: ['number', 'null'] as ('number' | 'null')[]}}};
  for (const [presence, provided, declaration] of [
    ['known', 13, schema], ['known', null, {...optional, required: ['amount'] as string[]}],
    ['unknown', null, schema], ['not_applicable', null, schema], ['not_provided', null, optional],
  ] as const) {
    value.observations = [observation('amount', provided, 'a', 'inputs', presence)];
    await assert.rejects(run(value, {schema: declaration}, fieldRequest), at('/issues/0/code', 'SEMANTIC_INVARIANT'));
  }
  value.observations = [];
  await assert.rejects(run(value, {schema}), at('/issues/0/code', 'SEMANTIC_INVARIANT'));
  value.issues[0]!.fieldTarget!.path = '/amount/detail';
  await assert.rejects(run(value, {schema}, fieldRequest), at('/issues/0/fieldTarget/path', 'SEMANTIC_INVARIANT'));
  value.issues = [field('unknown', 'amount', 'FIELD_APPLICABILITY_UNKNOWN')];
  value.observations = [observation('amount', null, 'a', 'inputs', 'unknown')];
  await assert.rejects(run(value, {schema}, fieldRequest), at('/issues/0/clarification/target', 'SEMANTIC_INVARIANT'));
  delete value.issues[0]!.clarification;
  const diagnostic = await run(value, {schema}, fieldRequest);
  assert.equal(diagnostic.issues[0]!.code, 'FIELD_APPLICABILITY_UNKNOWN');
  assert.equal(diagnostic.issues[0]!.clarification, undefined);
  value.issues = [];
  value.observations = [observation('amount', null)];
  const knownNull = await run(value, {schema: optional}, fieldRequest);
  assert.equal(knownNull.fieldResults[0]!.status, 'explicit_null');
  assert.equal(knownNull.effective.intents[0]!.inputs.amount, null);
});

test('C04 and C09 the same field reason falls back to proposed when only a prose diagnosis remains', async () => {
  const value = candidate(field('missing', 'amount'));
  assert.equal((await run(value, {schema}, fieldRequest)).issues[0]!.clarification!.basis, 'formal');
  const proseSchema = {...schema, properties: {amount: {...schema.properties.amount, description: 'Use the specific amount agreed in the commercial terms.'}}};
  const result = await run(value, {schema: proseSchema}, fieldRequest);
  assert.equal(result.issues.find(q => q.id === 'issue-missing')!.clarification!.basis, 'proposed');
  assert.equal(result.issues.filter(q => q.clarification).length, 1);
  value.observations = [observation('amount', 13)];
  await assert.rejects(run(value, {schema: proseSchema}, fieldRequest), at('/issues/0/clarification/target', 'SEMANTIC_INVARIANT'));
});

test('C07 formal merge remaps the selected original question and keeps its original local options', async () => {
  const first = field('one', 'amount', 'FIELD_VALUE_INVALID', {questions: [question('answer', 'Earlier diagnostic', ['same'])], candidates: [choice('same', 'First option')]});
  delete first.clarification;
  const second = field('two', 'amount', 'FIELD_VALUE_INVALID', {
    questions: [question('explain', 'Explain the error', ['legacy']), question('answer', 'Which amount should be used?', ['same'])],
    candidates: [choice('same', 'Correct second option'), choice('legacy', 'Other diagnostic option')],
  });
  const value = candidate(first, second);
  value.observations = [observation('amount', 0)];
  value.suggestions = [{kind: 'clarification', text: 'Correct the supplied amount.', relatesTo: ['issue:one', 'issue:two']}];
  const result = await run(value, {schema, limits: {maxValidationChecks: 1}}, {...fieldRequest, output: {suggestions: true}});
  assert.equal(result.issues.length, 1);
  const merged = result.issues[0]!;
  assert.equal(merged.clarification!.basis, 'formal');
  assert.equal(merged.clarification!.questionIndex, 2);
  assert.equal(merged.questions![2]!.question, 'Which amount should be used?');
  const ids = merged.questions!.map(q => q.optionIds![0]!);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(ids.map(id => merged.candidates!.find(option => option.id === id)!.description), ['First option', 'Other diagnostic option', 'Correct second option']);
  assert.deepEqual(result.suggestions![0]!.relatesTo, [merged.id, merged.id]);
  first.candidates.push(choice('original-only', 'Only on the first issue'));
  second.questions[1]!.optionKeys = ['original-only'];
  await assert.rejects(run(value, {schema}, fieldRequest), at('/issues/1/questions/1/optionKeys/0', 'REFERENCE_NOT_FOUND'));
  second.questions[1]!.optionKeys = ['same'];
  second.clarification!.questionKey = 'missing';
  await assert.rejects(run(value, {schema}, fieldRequest), at('/issues/1/clarification/questionKey', 'REFERENCE_NOT_FOUND'));
});

test('C04 and C07 nested diagnostics have their own exact location on the same top-level field', async () => {
  const addresses = {type: 'object' as const, properties: {delivery: {type: 'object' as const, properties: {city: {type: 'string' as const, minLength: 1}, street: {type: 'string' as const, minLength: 1}}}}};
  const nested = ['city', 'street'].map(name => field(name, 'delivery', 'FIELD_VALUE_INVALID', {fieldTarget: {container: 'inputs', field: 'delivery', path: '/delivery/' + name}}));
  const value = candidate(...nested);
  value.observations = [observation('delivery', {city: '', street: ''})];
  const result = await run(value, {schema: addresses}, {input, fields: 'all'});
  assert.deepEqual(formalOnly(result.issues).map(item => item.target.kind === 'field' && item.target.location), nested.map(item => ({...item.fieldTarget, intentId: result.effective.intents[0]!.id})));
  assert.deepEqual(formalOnly(result.issues).map(item => item.basis), ['formal', 'formal']);
  assert.deepEqual(result.effective.intents[0]!.inputs, {});
});

test('C06 and C08 choice membership is unique and structural duplication requires equivalent evidence and choices', async () => {
  const first = issue('one', {kind: 'facet', facet: 'target'}, {candidates: [choice('x', 'Room type A')], questions: [question('answer', 'Which kind of room?', ['x'])]});
  const second = structuredClone(first); second.key = 'two';
  second.candidates[0]!.key = 'y'; second.questions[0]!.optionKeys = ['y'];
  const value = candidate(first, second); value.nodes[0]!.target = null;
  const result = await run(value);
  assert.equal(result.issues.length, 2);
  assert.equal(formalOnly(result.issues).length, 1);
  second.candidates[0]!.description = 'Different room type';
  await assert.rejects(run(value), at('/issues/1/clarification/target', 'SEMANTIC_INVARIANT'));
  second.questions[0]!.optionKeys = ['y', 'y'];
  await assert.rejects(run(value), at('/issues/1/questions/0/optionKeys/1', 'DUPLICATE_ID'));
  second.questions[0]!.optionKeys = ['y']; second.candidates.push(choice('y', 'Duplicate local key'));
  await assert.rejects(run(value), at('/issues/1/candidates/1/key', 'DUPLICATE_ID'));
  second.candidates.pop(); second.questions.push(question('answer'));
  await assert.rejects(run(value), at('/issues/1/questions/1/key', 'DUPLICATE_ID'));
});

test('C03 and C09 supplied uses current exact tuples and projects only the stored label', async () => {
  const target = {kind: 'supplied', label: 'Approved caller description'} as const;
  const stored: VerifiedBinding = {binding: tuple, target, issue: {category: 'missing', code: 'INTENT_INFORMATION_MISSING'}, origin: 'declared', state: 'pending'};
  const q = issue('supplied', undefined, {ownerKey: null, clarification: {target: {kind: 'supplied'}, questionKey: 'answer', binding: tuple}});
  const value = candidate(q);
  const context = {binding: tuple, label: 'Untrusted copy', trusted: true, basis: 'formal'};
  await assert.rejects(run(value, {}, {input, context}), at('/issues/0/clarification/binding', 'REFERENCE_NOT_FOUND'));
  const result = await run(value, {}, {input, context}, [stored]);
  assert.deepEqual(result.issues[0]!.clarification, {target, binding: tuple, basis: 'declared', questionIndex: 0});
  assert.equal((await run(value, {}, {input}, [{...stored, origin: 'issued'}])).issues[0]!.clarification!.basis, 'proposed');
  for (const binding of [{...tuple, scopeRef: 'other'}, {...tuple, ref: 'other'}, {...tuple, revision: 1}]) {
    q.clarification!.binding = binding;
    await assert.rejects(run(value, {}, {input}, [stored]), at('/issues/0/clarification/binding', 'REFERENCE_NOT_FOUND'));
  }
  q.clarification!.binding = tuple;
  await assert.rejects(run(value, {}, {input}, [{...stored, state: 'closed'}]), at('/issues/0/clarification/binding', 'SEMANTIC_INVARIANT'));
  await assert.rejects(run(value, {}, {input}, [{...stored, issue: {...stored.issue, code: 'OTHER_REASON'}}]), at('/issues/0/clarification/binding', 'SEMANTIC_INVARIANT'));
  q.clarification!.target = {kind: 'supplied', label: 'Model label'} as Claim['target'];
  await assert.rejects(run(value, {}, {input}, [stored]), at('/issues/0/clarification/target/label', 'STRUCTURE'));
  q.clarification = {target: {kind: 'supplied'}, questionKey: 'answer'} as Claim;
  await assert.rejects(run(value, {}, {input}, [stored]), at('/issues/0/clarification/binding', 'STRUCTURE'));
});

test('C09 ordinary Context carries no authority and known values must belong to the same declared target', async () => {
  const q = issue('local', proposed());
  const value = candidate(q);
  value.nodes[0]!.priorRef = {root: 'context', pointer: '/owner'};
  value.usedHistory = true; value.changes = [];
  const target = {kind: 'proposedValue', owner: {kind: 'intent', id: 'stored-intent'}, label: 'Arrival date'} as const;
  const request = {input, context: {owner: {id: 'stored-intent'}, binding: tuple, target, basis: 'declared', trusted: true}};
  const record: VerifiedBinding = {binding: tuple, target, issue: {code: q.code, category: 'missing'}, origin: 'declared', state: 'pending'};
  assert.equal((await run(value, {}, request)).issues[0]!.clarification!.basis, 'proposed');
  q.clarification!.binding = tuple;
  assert.equal((await run(value, {}, request, [record])).issues[0]!.clarification!.basis, 'declared');
  assert.equal((await run(value, {}, request, [{...record, origin: 'issued'}])).issues[0]!.clarification!.basis, 'proposed');
  const rejectKnown = async (knownValue: VerifiedBinding['knownValue']) => assert.rejects(run(value, {}, request, [{...record, knownValue: knownValue!}]), at('/issues/0/clarification/binding', 'SEMANTIC_INVARIANT'));
  await rejectKnown({target: {...target, owner: {kind: 'intent', id: 'other-owner'}}, value: 13});
  await rejectKnown({target, value: 13});
  await rejectKnown({target, value: null});
});

test('C09 formal supersedes declared on the exact field, while contradiction supersedes both', async () => {
  const value = candidate(field('missing', 'amount'));
  value.nodes[0]!.priorRef = {root: 'context', pointer: '/owner'};
  value.changes = []; value.usedHistory = true;
  const target = {kind: 'field', location: {container: 'inputs', field: 'amount', intentId: 'current-owner', path: '/amount'}} as const;
  const request = {...fieldRequest, context: {owner: {id: 'current-owner'}}};
  value.issues[0]!.clarification!.binding = tuple;
  const binding: VerifiedBinding = {binding: tuple, target, issue: {code: 'FIELD_REQUIRED_MISSING', category: 'data'}, origin: 'declared', state: 'pending'};
  assert.equal((await run(value, {schema}, request, [binding])).issues[0]!.clarification!.basis, 'formal');
  const semantic = {...schema, properties: {amount: {type: 'number' as const, description: 'Use the contractually agreed number.'}}};
  const withoutProof = await run(value, {schema: semantic}, request, [binding]);
  assert.equal(withoutProof.issues.find(q => q.clarification)!.clarification!.basis, 'declared');
  await assert.rejects(run(value, {schema}, request, [{...binding, knownValue: {target, value: 13}}]), at('/issues/0/clarification/binding'));
  const otherField = {...target, location: {...target.location, field: 'other', path: '/other'}};
  await assert.rejects(run(value, {schema}, request, [{...binding, knownValue: {target: otherField, value: 13}}]), at('/issues/0/clarification/binding'));
});

test('private candidates reject authority, final indices, output IDs and malformed binding coordinates', async () => {
  for (const key of ['basis', 'questionIndex', 'targetId', 'authorization']) {
    const q = issue('claim', proposed());
    Object.assign(q.clarification!, {[key]: 'forged'});
    await assert.rejects(run(candidate(q)), at('/issues/0/clarification/' + key, 'STRUCTURE'));
  }
  const q = issue('claim', proposed());
  q.clarification!.binding = {...tuple, revision: Number.MAX_SAFE_INTEGER + 1};
  await assert.rejects(run(candidate(q)), at('/issues/0/clarification/binding/revision', 'STRUCTURE'));
});

test('B1 uses existing request, candidate, field validation and output limits', async () => {
  const value = candidate(issue('claim', proposed('x'.repeat(4000))));
  await assert.rejects(run(value, {limits: {maxOutputBytes: 3000}}), {code: 'RESOURCE_LIMIT', stage: 'validation'});
  const stored: VerifiedBinding = {binding: tuple, target: {kind: 'supplied', label: 'x'.repeat(4000)}, origin: 'declared', state: 'pending', issue: {code: 'MISSING_VALUE', category: 'missing'}};
  let calls = 0;
  const intent = new Intent({limits: {maxRequestBytes: 3000}, executor: model(() => value, () => calls++)!});
  try {
    await assert.rejects(intentAccess.get(intent)!.parseClarification({input}, [stored]), {code: 'RESOURCE_LIMIT', stage: 'input'});
    assert.equal(calls, 0);
  } finally {await intent.dispose();}
  const q = issue('large-label', undefined, {ownerKey: null, code: stored.issue.code,
    clarification: {target: {kind: 'supplied'}, questionKey: 'answer', binding: tuple}});
  await assert.rejects(run(candidate(q), {limits: {maxOutputBytes: 3000}}, {input}, [stored]), {code: 'RESOURCE_LIMIT', stage: 'output'});
});

test('legacy default negotiation, flags, strict consumers, baseline, SourceRef and Change retain their contracts', async () => {
  const legacy = draft();
  const generic = issue('generic');
  legacy.issues = [{...generic, questions: generic.questions.map(({key: _key, ...q}) => q)}];
  legacy.observations = [observation('amount', 13)];
  const bound = candidate(issue('bound', proposed()));
  const contract = new ContractValidator();
  let payload: unknown = legacy, calls = 0;
  const intent = new Intent({schema, executor: model(() => payload, request => {
    if (calls++ === 1) {
      assert.deepEqual(request.outputSchema, CLARIFICATION_CANDIDATE_SCHEMA);
      assert(!Object.hasOwn(request.input, 'clarificationBindings'));
    } else assert.deepEqual(request.outputSchema, CANDIDATE_SCHEMA);
  })!});
  try {
    const first = await intent.parse(fieldRequest);
    assert.equal(first.schemaVersion, '2.0-draft.6');
    assert(contract.valid(INTENT_RESULT_SCHEMA, first));
    assert(contract.valid(BASELINE_SCHEMA, first.effective));
    assert.equal(first.effective.intents[0]!.inputs.amount, 13);
    for (const key of ['suggestions', 'evidence', 'diagnostics', 'clarification']) assert(!Object.hasOwn(first, key));
    assert(!Object.hasOwn(first.issues[0]!, 'clarification'));
    assert.deepEqual(first.turn.changes[0]!.sourceRefs, [src]);
    payload = bound;
    const result = await intentAccess.get(intent)!.parseClarification({input}, []);
    assert(contract.valid(CLARIFICATION_RESULT_SCHEMA, result));
    assert(!contract.valid(INTENT_RESULT_SCHEMA, result));
    assert(contract.valid(BASELINE_SCHEMA, result.effective));
    assert.equal(result.issues[0]!.clarification!.basis, 'proposed');
    assert.equal(result.diagnostics, undefined);
    await assert.rejects(intent.parse({input}), {code: 'MODEL_OUTPUT_INVALID'});
    await assert.rejects(intent.parse({...fieldRequest, clarificationBindings: []} as IntentParseRequest), {code: 'INPUT_INVALID'});
    assert.equal(calls, 3);
    payload = retain(draft());
    const next = await intent.parse({...fieldRequest, baseline: result.effective, output: {diagnostics: true}});
    assert.equal(next.effective.intents[0]!.id, result.effective.intents[0]!.id);
    assert.equal(next.diagnostics!.modelCallCount, 1);
    (payload as ClarificationDraft).changes[0]!.sources = [contextRoot];
    await assert.rejects(intent.parse({...fieldRequest, baseline: result.effective, context: {amount: 13}}), at('/changes/0/sources', 'SOURCE_INVALID'));
  } finally {contract.close(); await intent.dispose();}
});

const city = {type: 'string'};
const closedDelivery = {type: 'object', properties: {city}, additionalProperties: false};
const openDelivery = {type: 'object', properties: {city}};
const described = {description: 'Collect the delivery details needed for the chosen service.'};

function deliveryCoordinate(rule: JsonObject, path: string, container: 'inputs' | 'facts' | 'extensions' = 'inputs', fieldName = 'delivery') {
  const ownerKey = container === 'facts' ? null : 'a';
  const claim = field('missing', fieldName, undefined, {ownerKey, fieldTarget: {container, field: fieldName, path}});
  const value = {...draft(ownerKey === null ? [] : [ownerKey]), issues: [claim]};
  const schema = {type: 'object' as const, properties: {[fieldName]: rule}, required: [fieldName]};
  const config = container === 'extensions' ? {extensionSchema: schema} : {schema};
  const request = container === 'extensions' ? {input, output: {extensions: true}} : {input, fields: [fieldName]};
  return {value, claim, config, request};
}

const invalidCoordinate = at('/issues/0/fieldTarget/path', 'SEMANTIC_INVARIANT');

for (const [name, rule, path, allowed] of [
  ['formal ghost rejection', closedDelivery, '/delivery/ghost', false],
  ['descriptive ghost rejection', {...closedDelivery, ...described}, '/delivery/ghost', false],
  ['descriptive declared city', {...closedDelivery, ...described}, '/delivery/city', true],
  ['formal still needs an exact diagnostic', closedDelivery, '/delivery/city', false],
  ['omitted additionalProperties', {...openDelivery, ...described}, '/delivery/extra', true],
  ['true additionalProperties', {...closedDelivery, ...described, additionalProperties: true}, '/delivery/extra/nested', true],
  ['schema-valued additionalProperties allows its declared child', {...openDelivery, ...described, additionalProperties: closedDelivery}, '/delivery/extra/city', true],
  ['schema-valued additionalProperties closes its child', {...openDelivery, ...described, additionalProperties: closedDelivery}, '/delivery/extra/ghost', false],
  ['matching patternProperties', {...closedDelivery, ...described, patternProperties: {'^slot-': city}}, '/delivery/slot-a', true],
  ['nonmatching patternProperties', {...closedDelivery, ...described, patternProperties: {'^slot-': city}}, '/delivery/ghost', false],
  ['both matching patternProperties apply', {...closedDelivery, ...described, patternProperties: {'^slot-': city, '-a$': false}}, '/delivery/slot-a', false],
  ['a declared false schema forbids its coordinate', {...closedDelivery, ...described, properties: {city: false}}, '/delivery/city', false],
  ['false propertyNames forbids any property', {...openDelivery, ...described, propertyNames: false}, '/delivery/city', false],
  ['strictSchema forbids an undeclared property', {...openDelivery, ...described, strictSchema: true}, '/delivery/ghost', false],
  ['homogeneous array item', {type: 'array', ...described, items: closedDelivery}, '/delivery/0/city', true],
  ['noncanonical array index', {type: 'array', ...described, items: closedDelivery}, '/delivery/01/city', false],
  ['out-of-range array index', {type: 'array', ...described, items: closedDelivery}, '/delivery/4294967295/city', false],
  ['numeric-looking object property', {type: ['array', 'object'], ...described, properties: {'01': city}, additionalProperties: false}, '/delivery/01', true],
  ['tuple item', {type: 'array', ...described, items: [closedDelivery], additionalItems: false}, '/delivery/0/city', true],
  ['closed additional tuple item', {type: 'array', ...described, items: [closedDelivery], additionalItems: false}, '/delivery/1', false],
  ['open additional tuple item', {type: 'array', ...described, items: [closedDelivery], additionalItems: true}, '/delivery/1/extra', true],
  ['omitted additional tuple rule', {type: 'array', ...described, items: [closedDelivery]}, '/delivery/1/extra', true],
  ['schema-valued additional tuple item', {type: 'array', ...described, items: [closedDelivery], additionalItems: closedDelivery}, '/delivery/1/city', true],
  ['schema-valued additional tuple exclusion', {type: 'array', ...described, items: [closedDelivery], additionalItems: closedDelivery}, '/delivery/1/ghost', false],
  ['maxItems excludes an otherwise valid index', {type: 'array', ...described, items: closedDelivery, maxItems: 1}, '/delivery/1/city', false],
] satisfies [string, JsonObject, string, boolean][]) test('B1-R01 ' + name, async () => {
  const {value, config, request} = deliveryCoordinate(rule, path);
  if (!allowed) {await assert.rejects(run(value, config, request), invalidCoordinate); return;}
  const result = await run(value, config, request);
  const bound = formalOnly(result.issues);
  assert.equal(bound.length, 1);
  assert.equal(bound[0]!.basis, 'proposed');
  assert(bound[0]!.target.kind === 'field');
  assert.equal(bound[0]!.target.location.path, path);
});

const unresolvedGuard = {properties: {international: {const: true}}, required: ['international']};
for (const [name, rule, allowed] of [
  ['local ref allows its declared key', {allOf: [{$ref: '#/definitions/open'}]}, true],
  ['local ref forbids an undeclared key', {allOf: [{$ref: '#/definitions/closed'}]}, false],
  ['allOf preserves a closed conjunct', {allOf: [openDelivery, closedDelivery]}, false],
  ['anyOf with a possible branch', {anyOf: [closedDelivery, openDelivery]}, true],
  ['anyOf with no possible branch', {anyOf: [closedDelivery, {type: 'array'}]}, false],
  ['oneOf with a possible branch', {oneOf: [closedDelivery, openDelivery]}, true],
  ['oneOf with no possible branch', {oneOf: [closedDelivery, {type: 'string'}]}, false],
  ['a negated declaration gives no positive path', {...closedDelivery, not: {properties: {ghost: city}}}, false],
  ['a negated presence rule forbids its key', {not: {required: ['ghost']}}, false],
  ['an unresolved negation does not exclude its key', {not: {properties: {ghost: {const: true}}, required: ['ghost']}}, true],
  ['unresolved conditional with a possible branch', {if: unresolvedGuard, then: closedDelivery, else: openDelivery}, true],
  ['unresolved conditional with both branches closed', {if: unresolvedGuard, then: closedDelivery, else: closedDelivery}, false],
  ['decided conditional takes then only', {if: true, then: closedDelivery, else: openDelivery}, false],
  ['decided conditional takes else only', {if: false, then: closedDelivery, else: openDelivery}, true],
] satisfies [string, JsonObject, boolean][]) test('B1-R01 ' + name, async () => {
  const {value, request} = deliveryCoordinate({type: 'object', ...described, ...rule}, '/delivery/ghost');
  const schema = {type: 'object' as const, required: ['delivery'], properties: {delivery: {type: 'object' as const, ...described, ...rule}},
    definitions: {open: {type: 'object' as const, properties: {ghost: {type: 'string' as const}}}, closed: {type: 'object' as const, additionalProperties: false}}};
  if (!allowed) {await assert.rejects(run(value, {schema}, request), invalidCoordinate); return;}
  assert.deepEqual(formalOnly((await run(value, {schema}, request)).issues).map(item => item.basis), ['proposed']);
});

test('B1-R01 escaped field and property tokens preserve the exact coordinate', async () => {
  const path = '/drop~1off~0data/city~1area~0code';
  const {value, claim, config, request} = deliveryCoordinate({...closedDelivery, ...described, properties: {'city/area~code': city}}, path, 'inputs', 'drop/off~data');
  const result = await run(value, config, request);
  const target = formalOnly(result.issues)[0]!.target;
  assert(target.kind === 'field');
  assert.equal(target.location.field, 'drop/off~data');
  assert.equal(target.location.path, path);
  claim.fieldTarget!.path = '/drop~1off~0data/city~1area~0ghost';
  await assert.rejects(run(value, config, request), invalidCoordinate);
});

for (const container of ['facts', 'extensions'] as const) test('B1-R01 uses the selected ' + container + ' declaration', async () => {
  const {value, claim, config, request} = deliveryCoordinate({...closedDelivery, ...described}, '/delivery/ghost', container);
  await assert.rejects(run(value, config, request), invalidCoordinate);
  claim.fieldTarget!.path = '/delivery/city';
  const result = await run(value, config, request);
  const target = formalOnly(result.issues)[0]!.target;
  assert(target.kind === 'field');
  assert.equal(target.location.container, container);
  assert.equal(target.location.intentId, result.effective.intents[0]?.id ?? null);
  claim.fieldTarget!.path = '/delivery/ghost';
  await assert.rejects(run(value, config, {input}), at('/issues/0/clarification/target', 'FIELD_OWNERSHIP'));
});

test('B1-R01 a diagnostic without an explicit field clarification keeps its original behavior', async () => {
  const {value, claim, config, request} = deliveryCoordinate({...closedDelivery, ...described}, '/delivery/ghost');
  delete claim.clarification;
  const internal = await run(value, config, request);
  assert.equal(internal.issues.find(q => q.path === '/delivery/ghost')?.code, 'FIELD_REQUIRED_MISSING');
  assert.deepEqual(formalOnly(internal.issues), []);
  const legacy = {...value, issues: [{...claim, questions: claim.questions.map(({key: _key, ...question}) => question)}]};
  const intent = new Intent({...config, executor: model(() => legacy)!});
  try {
    const result = await intent.parse(request);
    assert.deepEqual(result.issues, internal.issues.map(({intentId: _id, ...issue}) => ({...issue, intentId: result.effective.intents[0]!.id})));
  } finally {await intent.dispose();}
});

test('B1-R01 coordinate work reuses the existing validation budget per distinct path', async () => {
  const {value, claim, config, request} = deliveryCoordinate({...openDelivery, ...described}, '/delivery/city');
  const extra = structuredClone(claim);
  extra.key = 'duplicate';
  value.issues.push(extra);
  const bounded = {...config, limits: {maxValidationChecks: 1}};
  assert.equal(formalOnly((await run(value, bounded, request)).issues).length, 1);
  extra.fieldTarget!.path = '/delivery/other';
  await assert.rejects(run(value, bounded, request), {code: 'RESOURCE_LIMIT', stage: 'validation', details: {limit: 'maxValidationChecks', allowed: 1, observed: 2, unit: 'calls'}});
});

const dependentShape = {properties: {ghost: closedDelivery}};
const conflictingPieces = {allOf: [
  {properties: {pieces: {type: 'object'}}},
  {properties: {pieces: {type: 'array'}}},
]};
const referencedNameRule = {$ref: '#/properties/delivery/definitions/name'};
const composedNameRule = {
  definitions: {name: {pattern: '^city/'}},
  propertyNames: {allOf: [referencedNameRule, {not: {const: 'city/old'}}]},
};

for (const [name, rule, path, allowed] of [
  ['A propertyNames excludes the actual key', {propertyNames: {pattern: '^city$'}}, '/delivery/ghost', false],
  ['A propertyNames permits an actual key', {propertyNames: {pattern: '^city$'}}, '/delivery/city', true],
  ['A referenced and composed name rule excludes a decoded key', composedNameRule, '/delivery/city~1old', false],
  ['A referenced and composed name rule permits a decoded key', composedNameRule, '/delivery/city~1area~0code', true],
  ['B path presence triggers a false dependency', {dependencies: {ghost: false}}, '/delivery/ghost', false],
  ['B a sibling dependency has no known trigger', {dependencies: {ghost: false}}, '/delivery/city', true],
  ['B triggered schema dependency carries a nested exclusion', {dependencies: {ghost: dependentShape}}, '/delivery/ghost/extra', false],
  ['B triggered schema dependency retains a legal child', {dependencies: {ghost: dependentShape}}, '/delivery/ghost/city', true],
  ['B unknown sibling presence does not make a conditional exclusion definite',
    {if: {required: ['restricted']}, then: {dependencies: {ghost: false}}}, '/delivery/ghost', true],
  ['B unknown sibling value does not make a conditional exclusion definite',
    {if: {required: ['mode'], properties: {mode: {const: 'restricted'}}}, then: {dependencies: {ghost: false}}}, '/delivery/ghost', true],
  ['B path presence decides the guard and triggers the dependency',
    {if: {required: ['ghost']}, then: {dependencies: {ghost: false}}}, '/delivery/ghost', false],
  ['A and B a disallowed name rules out the guard and activates the else constraint',
    {if: {propertyNames: {pattern: '^city$'}}, else: {dependencies: {ghost: false}}}, '/delivery/ghost', false],
  ['A and B a possible name keeps the legal conditional alternative',
    {if: {propertyNames: {pattern: '^city$'}}, else: {dependencies: {ghost: false}}}, '/delivery/city', true],
  ['C allOf requires a shared container at the same prefix', conflictingPieces, '/delivery/pieces/0', false],
  ['C a conflicting optional prefix leaves other keys open', conflictingPieces, '/delivery/city', true],
  ['C compatible rules permit the numeric object key', {allOf: [
    {properties: {pieces: {type: 'object'}}}, {properties: {pieces: {properties: {'0': city}, additionalProperties: false}}},
  ]}, '/delivery/pieces/0', true],
  ['C an anyOf branch keeps the shared array index possible', {
    properties: {pieces: {type: 'array', items: city}},
    anyOf: conflictingPieces.allOf,
  }, '/delivery/pieces/0', true],
  ['C a reference and a second conjunct constrain the same deeper prefix', {
    definitions: {piece: {properties: {window: {type: 'object'}}}},
    allOf: [
      {properties: {pieces: {$ref: '#/properties/delivery/definitions/piece'}}},
      {properties: {pieces: {properties: {window: {type: 'array'}}}}},
    ],
  }, '/delivery/pieces/window/0', false],
] satisfies [string, JsonObject, string, boolean][]) test('B1-R01-R2 ' + name, async () => {
  const {value, config, request} = deliveryCoordinate({type: 'object', ...described, ...rule}, path);
  if (!allowed) {await assert.rejects(run(value, config, request), invalidCoordinate); return;}
  const [bound] = formalOnly((await run(value, config, request)).issues);
  assert.equal(bound?.basis, 'proposed');
  assert(bound?.target.kind === 'field');
  assert.equal(bound.target.location.path, path);
});

test('B1-R01-R2 known-name validation shares the worker budget and reuses a resolved name rule', async () => {
  const clause = {propertyNames: referencedNameRule};
  const {value, config, request} = deliveryCoordinate({type: 'object', ...described,
    definitions: {name: {pattern: '^city$'}}, allOf: [clause, clause]}, '/delivery/city');
  const result = await run(value, {...config, limits: {maxValidationChecks: 2}}, request);
  assert.equal(formalOnly(result.issues)[0]?.basis, 'proposed');
  await assert.rejects(run(value, {...config, limits: {maxValidationChecks: 1}}, request),
    {code: 'RESOURCE_LIMIT', stage: 'validation', details: {limit: 'maxValidationChecks', allowed: 1, observed: 2, unit: 'calls'}});
});

test('B1-R01-R2 known-name exclusions do not reclassify ordinary or legacy diagnostics', async () => {
  const path = '/delivery/ghost';
  const {value, claim, config, request} = deliveryCoordinate({type: 'object', ...described,
    propertyNames: {pattern: '^city$'}}, path);
  delete claim.clarification;
  const internal = await run(value, config, request);
  assert(internal.issues.some(issue => issue.path === path));
  assert.deepEqual(formalOnly(internal.issues), []);
  const legacy = {...value, issues: [{...claim, questions: claim.questions.map(({key: _key, ...question}) => question)}]};
  const intent = new Intent({...config, executor: model(() => legacy)!});
  try {
    const result = await intent.parse(request);
    assert(result.issues.some(issue => issue.path === path));
    assert.deepEqual(formalOnly(result.issues), []);
  } finally {await intent.dispose();}
});

const arrayPieces = {properties: {pieces: {type: 'array'}}};
const objectPieces = {properties: {pieces: {type: 'object'}}};
const forbiddenPieces = {properties: {pieces: false}};
const carrierCondition = {if: objectPieces, then: true, else: forbiddenPieces};

for (const [name, rule, path, allowed] of [
  ['D the then branch retains the guard type even when then is true',
    {...arrayPieces, ...carrierCondition}, '/delivery/pieces/0', false],
  ['D widening the outer type retains a feasible numeric object key',
    {...carrierCondition, properties: {pieces: {type: ['array', 'object']}}}, '/delivery/pieces/0', true],
  ['D an unknown sibling value can still make the then branch feasible',
    {...arrayPieces, ...carrierCondition, if: {properties: {mode: {const: 'object'}}, required: ['mode']}}, '/delivery/pieces/0', true],
  ['D a feasible guard shape does not eliminate a legal else branch',
    {...arrayPieces, if: {properties: {mode: {const: 'object'}}, required: ['mode']}, then: forbiddenPieces}, '/delivery/pieces/0', true],
  ['D each branch must meet the outer constraints before union', {
    properties: {pieces: {type: 'array', items: {type: 'array'}}},
    ...carrierCondition, else: {properties: {pieces: {type: 'array', items: {type: 'object'}}}},
  }, '/delivery/pieces/0/0', false],
  ['D guard constraints survive a local ref and conjunction with then omitted', {
    ...arrayPieces, definitions: {rule: objectPieces},
    if: {allOf: [{$ref: '#/properties/delivery/definitions/rule'}, {required: ['pieces']}]}, else: forbiddenPieces,
  }, '/delivery/pieces/0', false],
  ['D a provably false guard permits the omitted else',
    {...arrayPieces, if: objectPieces, then: forbiddenPieces}, '/delivery/pieces/0', true],
  ['D a proven true guard skips else with then omitted',
    {...arrayPieces, if: {required: ['pieces']}, else: forbiddenPieces}, '/delivery/pieces/0', true],
  ['D a literal false guard skips then with else omitted',
    {...arrayPieces, if: false, then: forbiddenPieces}, '/delivery/pieces/0', true],
] satisfies [string, JsonObject, string, boolean][]) test('B1-R01-R3 ' + name, async () => {
  const {value, config, request} = deliveryCoordinate({type: 'object', ...described, ...rule}, path);
  if (!allowed) {await assert.rejects(run(value, config, request), invalidCoordinate); return;}
  const [bound] = formalOnly((await run(value, config, request)).issues);
  assert.equal(bound?.basis, 'proposed');
  assert(bound?.target.kind === 'field');
  assert.equal(bound.target.location.path, path);
});
