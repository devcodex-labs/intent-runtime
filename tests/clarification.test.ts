import test from 'node:test';
import assert from 'node:assert/strict';
import {Intent, IntentError, type IntentConfig, type IntentParseRequest, type ModelRequest} from '../src/index.js';
import {intentAccess} from '../src/core/access.js';
import {ContractValidator} from '../src/internal/contracts.js';
import {BASELINE_SCHEMA, CANDIDATE_SCHEMA, INTENT_RESULT_SCHEMA} from '../src/contracts/generated.js';
import {CLARIFICATION_CANDIDATE_SCHEMA, CLARIFICATION_RESULT_SCHEMA} from '../src/contracts/clarification-schema.js';
import type {BindingRef, BoundIntentIssue, ClarificationDraft, ClarificationIssueDraft, VerifiedBinding} from '../src/contracts/clarification.js';
import {draft, observation, retain, src} from './helpers.js';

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
