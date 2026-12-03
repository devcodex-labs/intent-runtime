import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {Worker} from 'node:worker_threads';
import {Intent} from '../src/intent.js';
import {intentAccess} from '../src/core/access.js';
import {IntentError} from '../src/contracts/errors.js';
import type {AnswerDraft, Binding, BoundDraft, BoundParseRequest, BoundParseResult, ClarificationMaterials, Response} from '../src/contracts/clarification.js';
import type {EffectiveIntentSnapshot, IntentConfig, JsonObject, JsonValue, StructuredIntent} from '../src/contracts/public.js';
import {resolve} from '../src/internal/pointer.js';
import {draft, observation, retain, src} from './helpers.js';

const field = (name: string, id: string | null = 'owner', container = id === null ? 'facts' as const : 'inputs' as const): Binding => ({
  ref: name, revision: 1, state: 'pending', origin: 'declared',
  target: {kind: 'field', location: {container, intentId: id, field: name, path: '/' + name.replaceAll('~', '~0').replaceAll('/', '~1')}},
  issue: {category: 'data', code: 'FIELD_VALUE_INVALID'}, answerForm: {kind: 'open'},
});
const supplied = (ref: string): Binding => ({...field(ref), target: {kind: 'supplied', label: 'Preferred detail'}, issue: {category: 'ambiguity', code: 'PREFERENCE'}});
const value = (ref: string, item: JsonValue) => ({kind: 'value' as const, ref, revision: 1, value: item});
const choose = (ref: string, optionId: string) => ({kind: 'choice' as const, ref, revision: 1, optionId});
const decline = (ref: string) => ({kind: 'decline' as const, ref, revision: 1});
const input = (ref: string): Response => ({kind: 'input', ref, revision: 1});
const scopeRef = 'external-scope';
const withAnswers = (bindings: Binding[], ...responses: Response[]): ClarificationMaterials => ({scopeRef, bindings, responses});
const existing = (id: string, inputs: JsonObject): StructuredIntent => ({id, inputs, extensions: {}, children: [], constraints: [], references: [],
  domain: 'orders', action: 'deliver', target: 'package', goal: 'Deliver the existing package', understanding: 'clear'});
const snapshot = (...intents: StructuredIntent[]): EffectiveIntentSnapshot => ({schemaVersion: '2.0-draft.6', coverage: 'complete', scope: 'provided_materials', intents, constraints: [], relations: [], unresolved: []});
const schema = (properties: JsonObject, rules = {}): JsonObject => ({type: 'object', properties, ...rules});
const boolean = {type: 'boolean'}, number = {type: 'number'}, string = {type: 'string'};
const current = (answers: AnswerDraft[] = [], retainOwner = false): BoundDraft => {
  const item = retainOwner ? retain(draft()) : draft([]);
  item.kind = 'answer';
  if (retainOwner) item.changes = [];
  return {...item, issues: [], answers};
};
const link = (ref: string, name = ref, ownerKey: string | null = 'a'): AnswerDraft => ({
  answerRef: {kind: 'answer', scopeRef, ref, revision: 1},
  field: {container: ownerKey === null ? 'facts' : 'inputs', ownerKey, field: name},
});
function setup(config: Omit<IntentConfig, 'executor'>, model = () => current()) {
  let calls = 0;
  const sdk = new Intent({...config, executor: {id: 'b2-memory', async generate() {
    calls++;
    return {outcome: 'complete', text: JSON.stringify(model())};
  }}});
  const parse = (request: unknown, options?: {signal: AbortSignal}) => intentAccess.get(sdk)!.parseBound(request as BoundParseRequest, options);
  return {sdk, parse, calls: () => calls};
}
const error = (code: IntentError['code'], path?: string, violation?: string) => (cause: unknown): boolean => {
  assert.ok(cause instanceof IntentError);
  assert.equal(cause.code, code);
  if (violation) assert.deepEqual(cause.details?.violations?.[0], {rule: violation, path});
  else if (path) assert.equal(cause.details?.path, path);
  return true;
};
const answersOf = (result: BoundParseResult) => Object.fromEntries(result.turn.clarificationResults.map(answer => [answer.answerRef.ref, answer]));
function effect(result: BoundParseResult, ref: string, expected: JsonValue, path: string) {
  const answer = answersOf(result)[ref]!;
  assert.equal(answer.status, 'resolved');
  assert.equal(answer.fieldEffect?.valuePointer, path);
  assert.deepEqual(resolve(result, path).value, expected);
  const report = resolve(result, answer.fieldEffect!.fieldResultPointer).value as {status: string; sourceRefs?: unknown};
  assert.equal(report.status, expected === null ? 'explicit_null' : 'present');
  assert.equal(report.sourceRefs, undefined);
}

test('B2 preflight catches identity, write and request errors before executor dispatch', async t => {
  const f = setup({schema: schema({x: number, delivery: {type: 'object', additionalProperties: false, properties: {city: string}}})});
  t.after(() => f.sdk.dispose());
  const b = field('x');
  const choice: Binding = {...b, answerForm: {kind: 'choice', options: [{id: 'a', description: 'First'}]}};
  const nested: Binding = {...field('delivery'), target: {kind: 'field', location: {container: 'inputs', intentId: 'owner', field: 'delivery', path: '/delivery/city'}}};
  const badCoord: Binding = {...nested, target: {kind: 'field', location: {container: 'inputs', intentId: 'owner', field: 'delivery', path: '/delivery/ghost'}}};
  const prefix = '/clarification/responses/';
  const cases: Array<[string, unknown, string]> = [
    ['missing input and material', {}, '/clarification'],
    ['empty input', {input: '', clarification: withAnswers([b], value('x', 1))}, '/input'],
    ['blank input', {input: '  \n ', clarification: withAnswers([b], value('x', 1))}, '/input'],
    ['explicit undefined', {input: undefined}, '/input'],
    ['wrong input type', {input: false}, '/input'],
    ['empty responses', {clarification: withAnswers([b])}, '/clarification/responses'],
    ['text response without input', {clarification: withAnswers([b], input('x'))}, prefix + '0/kind'],
    ['unknown ref', {input: 'Answer', clarification: withAnswers([b], value('foreign', 1))}, prefix + '0/ref'],
    ['wrong revision', {input: 'Answer', clarification: withAnswers([b], {...value('x', 1), revision: 2})}, prefix + '0/revision'],
    ['closed', {input: 'Answer', clarification: withAnswers([{...b, state: 'closed'}], value('x', 1))}, prefix + '0/ref'],
    ['answered', {input: 'Answer', clarification: withAnswers([{...b, state: 'answered'}], value('x', 1))}, prefix + '0/ref'],
    ['duplicate response', {input: 'Answer', clarification: withAnswers([b], value('x', 1), decline('x'))}, prefix + '1/ref'],
    ['duplicate binding ref', {input: 'Answer', clarification: withAnswers([b, b])}, '/clarification/bindings/1/ref'],
    ['duplicate exact writing target', {input: 'Answer', clarification: withAnswers([b, {...b, ref: 'also'}], value('x', 1), value('also', 2))}, '/clarification/bindings/1/target'],
    ['unsafe revision', {input: 'Answer', clarification: withAnswers([{...b, revision: 2 ** 53}])}, '/clarification/bindings/0/revision'],
    ['invalid choice option', {input: 'Answer', clarification: withAnswers([choice], choose('x', 'b'))}, prefix + '0/optionId'],
    ['choice cannot submit raw value', {input: 'Answer', clarification: withAnswers([choice], value('x', 1))}, prefix + '0/kind'],
    ['open cannot submit choice', {input: 'Answer', clarification: withAnswers([b], choose('x', 'a'))}, prefix + '0/kind'],
    ['nested path cannot write leaf', {input: 'Answer', clarification: withAnswers([nested], value('delivery', 'Paris'))}, prefix + '0/ref'],
    ['nested path cannot write object', {input: 'Answer', clarification: withAnswers([nested], value('delivery', {city: 'Paris'}))}, prefix + '0/ref'],
    ['forbidden nested diagnostic', {input: 'Answer', fields: 'all', clarification: withAnswers([badCoord], input('delivery'))}, '/clarification/bindings/0/target/location/path'],
    ['foreign scope inside response', {input: 'Answer', clarification: {...withAnswers([b]), responses: [{...value('x', 1), scopeRef: 'foreign'}]}}, prefix + '0/scopeRef'],
  ];
  for (const [name, request, path] of cases) await t.test(name, () => assert.rejects(f.parse(request), error('INPUT_INVALID', path)));
  assert.equal(f.calls(), 0);
});

test('B2 local field write checks real value, report and round trip through current text recognition', async t => {
  let candidate = current([], true);
  const f = setup({schema: schema({delivery: {type: 'object', properties: {city: string}}, keep: number})}, () => candidate);
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {keep: 6}));
  const before = structuredClone(baseline);
  const bound = field('delivery');
  const r = await f.parse({baseline, fields: 'all', output: {diagnostics: true}, clarification: withAnswers([bound], value('delivery', {city: 'Paris'}))});
  assert.deepEqual(baseline, before);
  assert.equal(f.calls(), 0);
  assert.equal(r.diagnostics?.modelCallCount, 0);
  assert.equal(Object.hasOwn(r, 'input'), false);
  assert.equal(Object.hasOwn(r.turn, 'normalizedInput'), false);
  assert.deepEqual(r.turn.changes, []);
  assert.equal(r.turn.kind, 'answer');
  assert.deepEqual(r.effective.intents[0]?.inputs, {keep: 6, delivery: {city: 'Paris'}});
  effect(r, 'delivery', {city: 'Paris'}, '/effective/intents/0/inputs/delivery');
  candidate = current([], true);
  const next = await f.parse({input: 'Confirm the delivery', baseline: r.effective, fields: 'all'});
  assert.equal(f.calls(), 1);
  assert.deepEqual(next.effective.intents[0]?.inputs, r.effective.intents[0]?.inputs);
  assert.deepEqual(next.turn.clarificationResults, []);
});

test('B2 atomically applies valid VIP answer and proven invalidation, preserving unrelated old prose field', async t => {
  const vip = schema({isVip: boolean, discount: number, note: {...string, description: 'Carrier terminology'}, count: number}, {
    if: {properties: {isVip: {const: true}}, required: ['isVip']},
    then: {properties: {discount: {maximum: 20}}}, else: {properties: {discount: {maximum: 10}}},
  });
  const f = setup({schema: vip}); t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {isVip: true, discount: 15, note: 'retained', count: 1}));
  const b = field('isVip'), c = field('count'), d = field('discount');
  const run = (...response: Response[]) => f.parse({baseline, fields: 'all', clarification: withAnswers([b, c, d], ...response)});
  const failed = await run(value('isVip', 'invalid'));
  assert.deepEqual(failed.effective.intents[0]?.inputs, baseline.intents[0]?.inputs);
  assert.equal(answersOf(failed).isVip?.status, 'unresolved');
  assert.deepEqual(failed.fieldResults.map(item => [item.field, item.status]), [['isVip', 'invalid']]);
  const committed = await run(value('isVip', false));
  assert.deepEqual(committed.effective.intents[0]?.inputs, {isVip: false, note: 'retained', count: 1});
  assert.equal(committed.fieldResults.find(item => item.field === 'discount')?.status, 'invalidated');
  effect(committed, 'isVip', false, '/effective/intents/0/inputs/isVip');
  const independent = await run(value('isVip', 'invalid'), value('count', 2));
  assert.deepEqual(independent.effective.intents[0]?.inputs, {isVip: true, discount: 15, note: 'retained', count: 2});
  effect(independent, 'count', 2, '/effective/intents/0/inputs/count');
  const sameGroup = await run(value('isVip', false), value('discount', 15));
  assert.deepEqual(sameGroup.effective.intents[0]?.inputs, baseline.intents[0]?.inputs);
  assert.ok(sameGroup.fieldResults.every(item => !['present', 'invalidated'].includes(item.status)));
  assert.ok(sameGroup.turn.clarificationResults.every(item => item.status === 'unresolved' && !item.fieldEffect));
  assert.equal(f.calls(), 0);
});

test('B2 validates mutual answers together, with stable results across response order', async t => {
  const f = setup({schema: schema({x: number, y: number}, {dependencies: {x: ['y'], y: ['x']}})});
  t.after(() => f.sdk.dispose());
  const base = {baseline: snapshot(existing('owner', {})), fields: 'all'};
  const x = field('x'), y = field('y');
  const run = (...responses: Response[]) => f.parse({...base, clarification: withAnswers([x, y], ...responses)});
  const left = await run(value('x', 1), value('y', 2));
  const right = await run(value('y', 2), value('x', 1));
  assert.deepEqual(left.effective, right.effective);
  assert.deepEqual(answersOf(left), answersOf(right));
  effect(left, 'x', 1, '/effective/intents/0/inputs/x');
  effect(left, 'y', 2, '/effective/intents/0/inputs/y');
  const failed = await run(value('x', 1), value('y', false));
  assert.deepEqual(failed.effective.intents[0]?.inputs, {});
  assert.ok(failed.fieldResults.every(item => !['present', 'invalidated'].includes(item.status)));
  const absent = await run(value('x', 1));
  assert.equal(answersOf(absent).x?.status, 'unresolved');
  assert.equal(f.calls(), 0);
});

test('B2 rejects non-monotonic tentative invalidation after restoring removed bindings', async t => {
  // See both old values as invalid while the other is present. In the final
  // view each old value becomes legal when restored by itself.
  const guard = (other: string, invalidated: string) => ({if: {properties: {switch: {const: true}}, required: ['switch', other]},
    then: {properties: {[invalidated]: {maximum: 0}}}});
  const f = setup({schema: schema({switch: boolean, x: number, y: number}, {allOf: [guard('y', 'x'), guard('x', 'y')]})});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {switch: false, x: 2, y: 3}));
  const r = await f.parse({baseline, fields: 'all', clarification: withAnswers([field('switch')], value('switch', true))});
  assert.deepEqual(r.effective.intents[0]?.inputs, baseline.intents[0]?.inputs);
  assert.equal(answersOf(r).switch?.status, 'unresolved');
  assert.deepEqual(r.fieldResults.map(item => [item.field, item.status]), [['switch', 'unknown']]);
  assert.equal(f.calls(), 0);
});

test('B2 propagates proven presence invalidation through inherited fields and rechecks direct writes', async t => {
  const whenGateAbsent = (field: string) => ({if: {not: {required: ['gate']}}, then: {properties: {[field]: {maximum: 10}}}});
  const f = setup({schema: schema({switch: boolean, gate: boolean, discount: number, dependent: number, keep: number}, {allOf: [
    {if: {properties: {switch: {const: true}}, required: ['switch']}, then: {properties: {gate: {const: false}}}},
    whenGateAbsent('discount'), whenGateAbsent('dependent'),
  ]})});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {switch: false, gate: true, discount: 15, dependent: 8, keep: 99}));
  const changeSwitch = field('switch'), direct = field('dependent');
  const run = (...responses: Response[]) => f.parse({baseline, fields: ['switch', 'dependent'], clarification: withAnswers([changeSwitch, direct], ...responses)});
  const removal = await run(value('switch', true));
  assert.deepEqual(removal.effective.intents[0]?.inputs, {switch: true, dependent: 8, keep: 99});
  assert.deepEqual(removal.fieldResults.filter(item => item.status === 'invalidated').map(item => item.field), ['discount', 'gate']);
  const rollback = await run(value('switch', true), value('dependent', 15));
  assert.deepEqual(rollback.effective.intents[0]?.inputs, baseline.intents[0]?.inputs);
  assert.ok(rollback.turn.clarificationResults.every(item => item.status === 'unresolved' && !item.fieldEffect));
  assert.ok(rollback.fieldResults.every(item => !['present', 'invalidated'].includes(item.status)));
  assert.equal(f.calls(), 0);
  const shared = setup({schema: schema({switch: boolean, gate: boolean, discount: number, dependent: number}, {allOf: [
    {if: {properties: {switch: {const: true}}, required: ['switch']}, then: {properties: {gate: {const: false}}}},
    {if: {not: {required: ['gate']}}, then: {properties: {discount: {maximum: 10}, dependent: {maximum: 10}}}},
  ]})});
  t.after(() => shared.sdk.dispose());
  const inconclusive = await shared.parse({baseline, fields: ['switch'], clarification: withAnswers([changeSwitch], value('switch', true))});
  assert.deepEqual(inconclusive.effective.intents[0]?.inputs, baseline.intents[0]?.inputs);
  assert.deepEqual(inconclusive.fieldResults.map(item => [item.field, item.status]), [['switch', 'unknown']]);
  assert.equal(shared.calls(), 0);
});

test('B2 shared reads group writes even when an associated choice has no mapping or is unselected', async t => {
  const f = setup({schema: schema({gate: boolean, x: number, y: number, independent: number}, {allOf: [
    {if: {properties: {gate: {const: true}}, required: ['gate']}, then: {properties: {x: {maximum: 20}}}},
    {if: {properties: {gate: {const: true}}, required: ['gate']}, then: {properties: {y: {maximum: 20}}}},
  ]})});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {gate: true, x: 4, y: 8, independent: 0}));
  const b = field('x'), c: Binding = {...field('y'), answerForm: {kind: 'choice', options: [{id: 'absent', description: 'No mapping'}, {id: 'map', description: 'Ten', value: 10}]}}, i = field('independent');
  for (const [fields, option] of [['all', 'absent'], [['x', 'independent'], 'map']] as const) {
    const r = await f.parse({baseline, fields, clarification: withAnswers([b, c, i], value('x', 12), choose('y', option), value('independent', 2))});
    assert.deepEqual(r.effective.intents[0]?.inputs, {gate: true, x: 4, y: 8, independent: 2});
    assert.equal(answersOf(r).y?.selectedOptionId, option);
    assert.equal(answersOf(r).x?.status, 'unresolved');
    assert.equal(answersOf(r).y?.status, 'unresolved');
    effect(r, 'independent', 2, '/effective/intents/0/inputs/independent');
  }
  assert.equal(f.calls(), 0);
});

test('B2 an unprovided sibling is not proven absent by coverage', async t => {
  const f = setup({schema: schema({x: number, guard: boolean}, {
    if: {required: ['guard']}, then: {properties: {x: {maximum: 0}}},
  })});
  t.after(() => f.sdk.dispose());
  for (const coverage of ['partial', 'complete'] as const) {
    const b = field('x'), baseline = {...snapshot(existing('owner', {})), coverage};
    const r = await f.parse({baseline, fields: ['x'], clarification: withAnswers([b], value('x', 4))});
    assert.deepEqual(r.effective.intents[0]?.inputs, {});
    assert.equal(answersOf(r).x?.status, 'unresolved');
  }
  assert.equal(f.calls(), 0);
});

test('B2 writes extension only under the actual nested owner and selected output', async t => {
  const f = setup({extensionSchema: schema({'shipping/~mode': number})}); t.after(() => f.sdk.dispose());
  const baseline = snapshot({...existing('parent', {previous: 8}), children: [existing('child', {previous: 6})]});
  const b = field('shipping/~mode', 'child');
  if (b.target.kind !== 'field') assert.fail('expected test field');
  b.target.location.container = 'extensions';
  const request = {baseline, clarification: withAnswers([b], value(b.ref, 13))};
  const hidden = await f.parse(request);
  assert.deepEqual(hidden.effective.intents[0]?.children[0]?.extensions, {});
  assert.equal(answersOf(hidden)[b.ref]?.status, 'unresolved');
  const shown = await f.parse({...request, output: {extensions: true}});
  effect(shown, b.ref, 13, '/effective/intents/0/children/0/extensions/shipping~1~0mode');
  assert.deepEqual(shown.effective.intents[0]?.extensions, {});
  assert.deepEqual(shown.effective.intents[0]?.children[0]?.inputs, {previous: 6});
  assert.equal(f.calls(), 0);
});

test('B2 preserves pending unrelated old material and distinguishes absent owner, null, choice and decline', async t => {
  const f = setup({schema: schema({n: {type: ['null', 'number']}, unknown: {...number, description: 'Need route interpretation'}})});
  t.after(() => f.sdk.dispose());
  const nullable = field('n', null), absent = field('n', 'missing'), item = supplied('choice'), rejected = supplied('decline');
  const choice: Binding = {...item, answerForm: {kind: 'choice', options: [{id: 'yes', description: 'Select this'}]}};
  const empty: Binding = {...nullable, answerForm: {kind: 'choice', options: [{id: 'none', description: 'Absence'}]}};
  const map: Binding = {...empty, answerForm: {kind: 'choice', options: [{id: 'none', description: 'Explicit null', value: null}]}};
  const initial = await f.parse({fields: 'all', clarification: withAnswers([map, choice, rejected], choose('n', 'none'), choose('choice', 'yes'), decline('decline'))});
  assert.equal(initial.effective.coverage, 'unavailable');
  assert.deepEqual(initial.effective.intents, []);
  assert.equal(initial.effective.scope, 'current_request');
  effect(initial, 'n', null, '/turn/facts/n');
  assert.deepEqual(Object.values(answersOf(initial)).map(item => [item.status, item.selectedOptionId]), [['resolved', 'none'], ['resolved', 'yes'], ['declined', undefined]]);
  const noMapping = await f.parse({fields: 'all', clarification: withAnswers([empty], choose('n', 'none'))});
  assert.equal(answersOf(noMapping).n?.status, 'unresolved');
  assert.deepEqual(noMapping.turn.facts, {});
  const priorRoot: Binding = {...nullable, knownValueRef: {root: 'context', pointer: '/facts/n'}};
  const confirmedRoot = await f.parse({fields: 'all', context: {facts: {n: null}}, clarification: withAnswers([priorRoot], value('n', null))});
  assert.deepEqual(confirmedRoot.turn.facts, {n: null});
  assert.equal(answersOf(confirmedRoot).n?.status, 'resolved');
  assert.equal(answersOf(confirmedRoot).n?.fieldEffect, undefined);
  const baseline = {...snapshot(existing('owner', {n: null})), coverage: 'partial' as const, unresolved: ['Needs warehouse confirmation']};
  const same = field('n'), differentOwner = {...absent, ref: 'outside'};
  const effects = await f.parse({baseline, fields: 'all', clarification: withAnswers([same, differentOwner], value('n', null), value('outside', 2))});
  assert.equal(answersOf(effects).n?.status, 'resolved');
  assert.equal(answersOf(effects).n?.fieldEffect, undefined);
  assert.equal(answersOf(effects).outside?.status, 'unresolved');
  assert.deepEqual(effects.effective.unresolved, baseline.unresolved);
  assert.deepEqual(effects.effective.intents, baseline.intents);
  const unknown = await f.parse({fields: 'all', clarification: withAnswers([field('unknown', null), item], value('unknown', 5), value('choice', {arbitrary: true}))});
  assert.deepEqual(unknown.turn.facts, {});
  assert.ok(unknown.turn.clarificationResults.every(item => item.status === 'unresolved'));
  assert.equal(f.calls(), 0);
});

test('B2 strict supplied baseline checks recursive namespaces, reference and constraint placement', async t => {
  const f = setup({schema: schema({x: number})}); t.after(() => f.sdk.dispose());
  const parent = existing('owner', {}), c = {id: 'owner', kind: 'requirement' as const, text: 'Keep the old structure', scope: {type: 'intent' as const, intentId: 'owner'}};
  const run = (baseline: EffectiveIntentSnapshot) => f.parse({baseline, fields: 'all', clarification: withAnswers([field('x')], value('x', 4))});
  await assert.rejects(run(snapshot({...parent, children: [existing('owner', {})]})), error('INPUT_INVALID', '/baseline/intents/0/children/0/id'));
  await assert.rejects(run(snapshot({...parent, references: [{id: 'a', kind: 'intent', ref: 'absent', resolved: true}]})), error('INPUT_INVALID', '/baseline/intents/0/references/0/ref'));
  await assert.rejects(run(snapshot({...parent, constraints: [{...c, scope: {type: 'global'}}]})), error('INPUT_INVALID', '/baseline/intents/0/constraints/0/scope'));
  await assert.rejects(run({...snapshot(parent), constraints: [c]}), error('INPUT_INVALID', '/baseline/constraints/0/scope'));
  await assert.rejects(run(snapshot({...parent, constraints: [{...c, scope: {type: 'target', intentId: 'owner', referenceId: 'not-owned'}}]})), error('INPUT_INVALID', '/baseline/intents/0/constraints/0/scope/referenceId'));
  const valid = await run(snapshot({...parent, constraints: [c]}));
  effect(valid, 'x', 4, '/effective/intents/0/inputs/x');
  assert.deepEqual(valid.effective.intents[0]?.constraints, [c]);
  const illegal = snapshot({...parent, references: [{id: 'a', kind: 'source', ref: 'external', resolved: true,
    sourceRefs: [{root: 'answer', pointer: ''} as never]}]});
  await assert.rejects(run(illegal), error('INPUT_INVALID', '/baseline'));
  assert.equal(f.calls(), 0);
});

test('B2 preflight rejects same-valued wrong source and a known null asserted missing', async t => {
  const f = setup({schema: schema({first: number, second: number, third: {type: ['null', 'number']}})});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {first: 13, second: 13, third: null}));
  const ref = (pointer: string) => ({root: 'baseline' as const, pointer});
  const run = (b: Binding) => f.parse({input: 'Answer', baseline, fields: 'all', clarification: withAnswers([b], input(b.ref))});
  await assert.rejects(run({...field('first'), knownValueRef: ref('/intents/0/inputs/second')}), error('INPUT_INVALID', '/clarification/bindings/0/knownValueRef/pointer'));
  await assert.rejects(run({...field('third'), issue: {category: 'data', code: 'FIELD_REQUIRED_MISSING'}}), error('INPUT_INVALID', '/clarification/bindings/0/issue'));
  await assert.rejects(run({...field('first'), knownValueRef: {root: 'input', pointer: ''}}), error('INPUT_INVALID', '/clarification/bindings/0/knownValueRef/root'));
  assert.equal(f.calls(), 0);
  const changed = setup({schema: schema({third: number})}); t.after(() => changed.sdk.dispose());
  const b = {...field('third'), issue: {category: 'data' as const, code: 'FIELD_REQUIRED_MISSING'}};
  const corrected = await changed.parse({baseline, fields: 'all', clarification: withAnswers([b], value('third', 13))});
  effect(corrected, 'third', 13, '/effective/intents/0/inputs/third');
  assert.equal(changed.calls(), 0);
});

test('B2 bound questions preserve exact approved options and compute basis from current frozen records', async t => {
  const b: Binding = {...supplied('pick'), answerForm: {kind: 'choice', options: [{id: 'frozen', description: 'Exact meaning', value: 13}]}};
  const candidate = current();
  candidate.issues = [{key: 'pick', ownerKey: null, fieldTarget: null, code: b.issue.code, category: b.issue.category, message: 'Select the clarification option.',
    sources: [src], candidates: [{key: 'frozen', description: 'Exact meaning', intentKey: null, sources: [src]}],
    questions: [{key: 'question', question: 'Which option?', optionKeys: ['frozen']}],
    clarification: {target: {kind: 'supplied'}, questionKey: 'question', binding: {scopeRef, ref: b.ref, revision: b.revision}}}];
  const f = setup({}, () => candidate); t.after(() => f.sdk.dispose());
  const run = (binding: Binding) => f.parse({input: 'Clarify the request', clarification: withAnswers([binding])});
  const declared = await run(b);
  const proposed = await run({...b, origin: 'issued'});
  assert.equal(declared.issues[0]?.clarification?.basis, 'declared');
  assert.equal(proposed.issues[0]?.clarification?.basis, 'proposed');
  assert.deepEqual(declared.issues[0]?.questions?.[0]?.optionIds, ['frozen']);
  assert.deepEqual(declared.issues[0]?.clarification?.target, b.target);
  candidate.issues[0]!.candidates[0]!.description = 'Changed meaning';
  await assert.rejects(run(b), error('MODEL_OUTPUT_INVALID', '/issues/0/questions/0/optionKeys', 'SEMANTIC_INVARIANT'));
  assert.equal(f.calls(), 3);
});

test('B2 text association is exact, validated before projection, and keeps real current source rules', async t => {
  let candidate = current([link('x')], true);
  const f = setup({schema: schema({x: number, y: number})}, () => candidate); t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {x: 6, y: 13}));
  const request = {input: 'Use the supplied answer', baseline, fields: 'all', output: {diagnostics: true}, clarification: withAnswers([field('x')], value('x', 13))};
  const r = await f.parse(request);
  assert.equal(r.input, request.input);
  assert.equal(r.diagnostics?.modelCallCount, 1);
  assert.deepEqual(r.turn.changes, []);
  effect(r, 'x', 13, '/effective/intents/0/inputs/x');
  candidate = current([link('x', 'y')], true);
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/answers/0/field/field', 'FIELD_OWNERSHIP'));
  candidate = current([link('x')], true);
  candidate.answers![0]!.answerRef.scopeRef = 'foreign';
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/answers/0/answerRef', 'REFERENCE_NOT_FOUND'));
  candidate = current([link('x')], true);
  candidate.observations = [observation('x', 14)];
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/observations/0/valueJson', 'SEMANTIC_INVARIANT'));
  candidate.answers = [];
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/observations/0/valueJson', 'SEMANTIC_INVARIANT'));
  candidate.answers = [link('x')];
  candidate.observations = [observation('x', 13)];
  candidate.observations[0]!.sources = [];
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/observations/0', 'SOURCE_INVALID'));
  candidate = {...draft(['new']), issues: [], answers: []};
  candidate.changes[0]!.sources = [link('x').answerRef as never];
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID'));
  candidate.changes[0]!.sources = [];
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/changes/0/sources', 'SOURCE_INVALID'));
  assert.equal(f.calls(), 8);
});

test('B2 text receives one receipt per accepted answer, plus original independent change on decline', async t => {
  const open = supplied('open'), pick = supplied('pick'), pending = supplied('pending'), skipped = supplied('skip');
  pick.answerForm = {kind: 'choice', options: [{id: 'a', description: 'First'}]};
  const interpretation = (ref: string, optionId?: string): AnswerDraft => ({answerRef: {kind: 'answer', scopeRef, ref, revision: 1},
    interpretation: {explanation: 'Matches the explicit answer.', sources: [src], ...(optionId ? {optionId} : {})}});
  let candidate: BoundDraft = {...draft(['independent']), issues: [], answers: [interpretation('open'), interpretation('pick', 'a')]};
  const f = setup({}, () => candidate); t.after(() => f.sdk.dispose());
  const request = {input: 'First option, the other detail, and a separate request', clarification: withAnswers([open, pick, pending, skipped], input('open'), input('pick'), input('pending'), decline('skip'))};
  const result = await f.parse(request);
  assert.equal(result.status, 'partial');
  assert.equal(result.turn.changes.length, 1);
  assert.deepEqual(result.turn.changes[0]?.sourceRefs, [src]);
  assert.deepEqual(result.turn.clarificationResults.map(item => [item.status, item.selectedOptionId]), [['resolved', undefined], ['resolved', 'a'], ['unresolved', undefined], ['declined', undefined]]);
  candidate.answers = [interpretation('pick', 'b')];
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/answers/0/interpretation/optionId', 'REFERENCE_NOT_FOUND'));
  const missing = {...open, issue: {category: 'missing' as const, code: 'PREFERENCE'}};
  candidate = current([interpretation('open')]);
  const answerRef = interpretation('open').answerRef;
  candidate.issues = [{key: 'same', ownerKey: null, sources: [src], fieldTarget: null, code: 'PREFERENCE', category: 'missing', message: 'The same detail', candidates: [],
    questions: [{key: 'q', question: 'Which detail?', optionKeys: []}], clarification: {target: {kind: 'supplied'}, questionKey: 'q', binding: {scopeRef, ref: answerRef.ref, revision: 1}}}];
  await assert.rejects(f.parse({input: 'The answer', clarification: withAnswers([missing], input('open'))}), error('MODEL_OUTPUT_INVALID', '/issues/0/clarification/binding', 'SEMANTIC_INVARIANT'));
  assert.equal(f.calls(), 3);
});

test('B2 free text can settle a nested diagnostic through the original field observation', async t => {
  const delivery = field('delivery');
  if (delivery.target.kind !== 'field') assert.fail('expected field fixture');
  delivery.target.location.path = '/delivery/city';
  const association: AnswerDraft = {...link('delivery'), interpretation: {explanation: 'The user supplied the city.', sources: [src]}};
  const candidate = current([association], true);
  candidate.observations = [observation('delivery', {city: 'Paris'})];
  const f = setup({schema: schema({delivery: {type: 'object', properties: {city: string}, required: ['city']}})}, () => candidate);
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {}));
  const request = {input: 'Paris', fields: 'all', baseline, clarification: withAnswers([delivery], input('delivery'))};
  const r = await f.parse(request);
  assert.equal(answersOf(r).delivery?.status, 'resolved');
  assert.equal(answersOf(r).delivery?.fieldEffect, undefined);
  assert.deepEqual(r.effective.intents[0]?.inputs, {delivery: {city: 'Paris'}});
  assert.deepEqual(r.fieldResults[0]?.sourceRefs, [src]);
  assert.equal(f.calls(), 1);
});

test('B2 freezes input, applies shared resource error paths, and never invokes request accessors', async t => {
  const f = setup({schema: schema({x: number}), limits: {maxValidationChecks: 1}}); t.after(() => f.sdk.dispose());
  const b = field('x', null);
  const request = {fields: 'all', clarification: withAnswers([b], value('x', 3))};
  await assert.rejects(f.parse(request), error('RESOURCE_LIMIT'));
  let accessed = 0;
  const bad = Object.defineProperty({}, 'value', {enumerable: true, get() {accessed++; return 1;}});
  await assert.rejects(f.parse({...request, clarification: withAnswers([b], value('x', bad))}), error('INPUT_INVALID'));
  assert.equal(accessed, 0);
  const circular: JsonObject = {}; circular.circular = circular;
  await assert.rejects(f.parse({...request, clarification: withAnswers([b], value('x', circular))}), error('INPUT_INVALID'));
  const g = setup({schema: schema({x: number})}); t.after(() => g.sdk.dispose());
  const pending = g.parse(request);
  (request.clarification.responses[0] as ReturnType<typeof value>).value = false;
  const result = await pending;
  effect(result, 'x', 3, '/turn/facts/x');
  assert.equal(f.calls() + g.calls(), 0);
});

test('B2 applies shared byte and depth limits to input-free requests and results', async t => {
  const resource = (stage: IntentError['stage'], name: string) => (cause: unknown) => {
    error('RESOURCE_LIMIT')(cause);
    assert.ok(cause instanceof IntentError);
    assert.equal(cause.stage, stage);
    assert.equal(cause.details?.limit, name);
    return true;
  };
  const size = setup({limits: {maxRequestBytes: 512}}), depth = setup({limits: {maxDepth: 8}}), output = setup({limits: {maxOutputBytes: 128}});
  t.after(async () => {await Promise.all([size.sdk.dispose(), depth.sdk.dispose(), output.sdk.dispose()]);});
  const b = supplied('opaque');
  await assert.rejects(size.parse({clarification: withAnswers([b], value('opaque', 'x'.repeat(1024)))}), resource('input', 'maxRequestBytes'));
  const deep: JsonValue = Array.from({length: 12}).reduce<JsonValue>(inner => [inner], null);
  await assert.rejects(depth.parse({clarification: withAnswers([b], value('opaque', deep))}), resource('input', 'maxDepth'));
  await assert.rejects(output.parse({clarification: withAnswers([b], decline('opaque'))}), resource('output', 'maxOutputBytes'));
  assert.equal(size.calls() + depth.calls() + output.calls(), 0);
});

test('B2 coordinate preflight and text field proof share one validation budget', async t => {
  const candidate = current();
  candidate.observations = [observation('delivery', {city: 'Paris'}, null, 'facts')];
  const delivery = field('delivery', null);
  if (delivery.target.kind !== 'field') assert.fail('expected field fixture');
  delivery.target.location.path = '/delivery/city';
  const request = {input: 'Use Paris', fields: 'all', clarification: withAnswers([delivery])};
  for (const maxValidationChecks of [1, 2]) {
    const f = setup({schema: schema({delivery: {type: 'object', properties: {city: string}}}), limits: {maxValidationChecks}}, () => candidate);
    t.after(() => f.sdk.dispose());
    if (maxValidationChecks === 1) await assert.rejects(f.parse(request), error('RESOURCE_LIMIT'));
    else assert.deepEqual((await f.parse(request)).turn.facts, {delivery: {city: 'Paris'}});
    assert.equal(f.calls(), 1);
  }
});

test('B2-R1 R01 invalidates a retained field governed only by conditional branches', async t => {
  const f = setup({schema: schema({isVip: boolean}, {
    if: {properties: {isVip: {const: true}}, required: ['isVip']},
    then: {properties: {discount: {maximum: 20}}}, else: {properties: {discount: {maximum: 10}}},
  })});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {isVip: true, discount: 15, unrelated: 9}));
  const r = await f.parse({baseline, fields: ['isVip'], clarification: withAnswers([field('isVip')], value('isVip', false))});
  assert.deepEqual(baseline.intents[0]?.inputs, {isVip: true, discount: 15, unrelated: 9});
  assert.deepEqual(r.effective.intents[0]?.inputs, {isVip: false, unrelated: 9});
  assert.equal(r.fieldResults.find(item => item.field === 'discount')?.status, 'invalidated');
  assert.ok(r.issues.some(item => item.field === 'discount' && item.code === 'FIELD_INVALIDATED'));
  effect(r, 'isVip', false, '/effective/intents/0/inputs/isVip');
  assert.equal(f.calls(), 0);
});

test('B2-R1 R01 follows inherited presence reads through a schema reference without granting direct writes', async t => {
  const f = setup({schema: schema({switch: boolean, independent: number}, {
    definitions: {gate: {if: {properties: {switch: {const: true}}, required: ['switch']}, then: {properties: {gate: {const: false}}}}},
    allOf: [{$ref: '#/definitions/gate'}, {if: {not: {required: ['gate']}}, then: {properties: {discount: {maximum: 10}}}}],
  })});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {switch: false, gate: true, discount: 15, independent: 1}));
  const bindings = [field('switch'), field('discount'), field('independent')];
  const run = (...responses: Response[]) => f.parse({baseline, fields: 'all', clarification: withAnswers(bindings, ...responses)});
  const changed = await run(value('switch', true));
  assert.deepEqual(changed.effective.intents[0]?.inputs, {switch: true, independent: 1});
  assert.deepEqual(changed.fieldResults.filter(item => item.status === 'invalidated').map(item => item.field), ['discount', 'gate']);
  const rollback = await run(value('switch', true), value('discount', 2), value('independent', 3));
  assert.deepEqual(rollback.effective.intents[0]?.inputs, {switch: false, gate: true, discount: 15, independent: 3});
  assert.equal(answersOf(rollback).switch?.status, 'unresolved');
  assert.equal(answersOf(rollback).discount?.status, 'unresolved');
  effect(rollback, 'independent', 3, '/effective/intents/0/inputs/independent');
  assert.equal(f.calls(), 0);
});

test('B2-R1 R01 keeps the group intact for a closed conditional rule with dynamic presence', async t => {
  const f = setup({schema: schema({switch: boolean}, {
    if: {properties: {switch: {const: true}}, required: ['switch']},
    then: {properties: {switch: boolean}, additionalProperties: false},
  })});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {switch: false, inherited: 15}));
  const r = await f.parse({baseline, fields: 'all', clarification: withAnswers([field('switch')], value('switch', true))});
  assert.deepEqual(r.effective.intents[0]?.inputs, {switch: false, inherited: 15});
  assert.equal(answersOf(r).switch?.status, 'unresolved');
  assert.ok(r.fieldResults.every(report => report.status !== 'invalidated' && report.status !== 'present'));
  assert.equal(f.calls(), 0);
});

test('B2-R1 R01 a fixed closed root needs no proof of unrelated declared siblings', async t => {
  const properties: JsonObject = {count: number, ...Object.fromEntries(Array.from({length: 9}, (_, i) => ['optional' + i, number]))};
  const f = setup({schema: schema(properties, {additionalProperties: false}), limits: {maxValidationChecks: 16}});
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {count: 1}));
  const r = await f.parse({baseline, fields: ['count'], clarification: withAnswers([field('count')], value('count', 2))});
  assert.deepEqual(r.effective.intents[0]?.inputs, {count: 2});
  effect(r, 'count', 2, '/effective/intents/0/inputs/count');
  assert.equal(f.calls(), 0);
});

test('B2-R1 R02 rejects text observations which contradict a frozen choice before projection', async t => {
  const retention = field('retentionMonths');
  retention.answerForm = {kind: 'choice', options: [{id: 'thirteen', description: 'Thirteen', value: 13}, {id: 'twenty-four', description: 'Twenty-four', value: 24}]};
  const association: AnswerDraft = {...link(retention.ref), interpretation: {explanation: 'The user chose thirteen.', sources: [src], optionId: 'thirteen'}};
  const candidate = current([association], true);
  const f = setup({schema: schema({retentionMonths: number})}, () => candidate);
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {retentionMonths: 6}));
  const request = {input: 'Thirteen', baseline, fields: 'all', clarification: withAnswers([retention], input(retention.ref))};
  candidate.observations = [observation(retention.ref, 13)];
  const r = await f.parse(request);
  assert.deepEqual(r.effective.intents[0]?.inputs, {retentionMonths: 13});
  assert.equal(answersOf(r)[retention.ref]?.status, 'resolved');
  assert.equal(answersOf(r)[retention.ref]?.selectedOptionId, 'thirteen');
  assert.equal(f.calls(), 1);
  candidate.observations = [observation(retention.ref, 14)];
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/observations/0/valueJson', 'SEMANTIC_INVARIANT'));
  assert.equal(f.calls(), 2);
  assert.deepEqual(baseline.intents[0]?.inputs, {retentionMonths: 6});
});

test('B2-R1 R02 distinguishes explicit null from no mapping at the exact observed path', async t => {
  const b = field('delivery');
  if (b.target.kind !== 'field') assert.fail('expected a field binding');
  b.target.location.path = '/delivery/city';
  b.answerForm = {kind: 'choice', options: [{id: 'none', description: 'No city', value: null}, {id: 'unknown', description: 'Unmapped'}]};
  const association: AnswerDraft = {...link(b.ref), interpretation: {explanation: 'The user chose no city.', sources: [src], optionId: 'none'}};
  const candidate = current([association], true);
  const f = setup({schema: schema({delivery: {type: 'object', properties: {city: {type: ['string', 'null']}, other: number}}})}, () => candidate);
  t.after(() => f.sdk.dispose());
  const baseline = snapshot(existing('owner', {delivery: {city: 'Paris', other: 6}}));
  const request = {input: 'Select no city and use 13 for the separate detail.', baseline, fields: 'all', clarification: withAnswers([b], input(b.ref))};
  candidate.observations = [observation('delivery', {city: null, other: 13})];
  const r = await f.parse(request);
  assert.equal(answersOf(r).delivery?.status, 'resolved');
  assert.equal(answersOf(r).delivery?.selectedOptionId, 'none');
  assert.deepEqual(r.effective.intents[0]?.inputs, {delivery: {city: null, other: 13}});
  association.interpretation!.optionId = 'unknown';
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/observations/0/valueJson', 'SEMANTIC_INVARIANT'));
  candidate.observations = [];
  const unresolved = await f.parse(request);
  assert.equal(answersOf(unresolved).delivery?.status, 'unresolved');
  assert.deepEqual(unresolved.effective.intents[0]?.inputs, baseline.intents[0]?.inputs);
  assert.equal(f.calls(), 3);
});

test('B2-R02-A distinguishes omitted nested answers from present contradictory values', async t => {
  const delivery = field('delivery');
  if (delivery.target.kind !== 'field') assert.fail('expected a field binding');
  delivery.target.location.path = '/delivery/city';
  delivery.answerForm = {kind: 'choice', options: [
    {id: 'paris', description: 'Paris', value: 'Paris'},
    {id: 'none', description: 'No city', value: null},
    {id: 'unmapped', description: 'Unmapped city'},
  ]};
  const before = {delivery: {window: 6}};
  const baseline = snapshot(existing('owner', before));
  const windowQuote = {...src, quote: 'Set the delivery window to 13.'};
  const matchedQuote = {...src, quote: 'I choose Paris.'};
  const noCityQuote = {...src, quote: 'I choose no city.'};
  const unmappedQuote = {...src, quote: 'I choose the unmapped city.'};
  const f = setup({schema: schema({delivery: {type: 'object', properties: {city: {type: ['string', 'null']}, window: number},
    required: ['window'], additionalProperties: false}})}, () => candidate);
  const candidate = current([], true);
  t.after(() => f.sdk.dispose());

  const cases = [
    {name: 'mapped city omitted', option: 'paris', quote: matchedQuote, observed: {window: 13}, status: 'unresolved'},
    {name: 'unmapped city omitted', option: 'unmapped', quote: unmappedQuote, observed: {window: 13}, status: 'unresolved'},
    {name: 'city matches the mapping', option: 'paris', quote: matchedQuote, observed: {city: 'Paris', window: 13}, status: 'resolved'},
    {name: 'explicit null matches the null mapping', option: 'none', quote: noCityQuote, observed: {city: null, window: 13}, status: 'resolved'},
    {name: 'explicit null conflicts with a mapped city', option: 'paris', quote: matchedQuote, observed: {city: null, window: 13}},
    {name: 'present city contradicts the mapping', option: 'paris', quote: matchedQuote, observed: {city: 'Lyon', window: 13}},
    {name: 'present unmapped city cannot supply a value', option: 'unmapped', quote: unmappedQuote, observed: {city: 'Lyon', window: 13}},
    {name: 'window update without an answer link', option: undefined, quote: matchedQuote, observed: {window: 13}, status: 'unresolved'},
  ] as const;
  const association = (option: string, quote = matchedQuote): AnswerDraft => ({...link(delivery.ref),
    interpretation: {explanation: 'The text selects this option.', sources: [quote], optionId: option}});
  const run = (quote = matchedQuote, prior = baseline) => f.parse({input: `${quote.quote} ${windowQuote.quote}`,
    baseline: prior, fields: 'all', clarification: withAnswers([delivery], input(delivery.ref))});
  for (const item of cases) await t.test(item.name, async () => {
    const calls = f.calls();
    candidate.answers = item.option ? [association(item.option, item.quote)] : [];
    const obs = observation('delivery', item.observed);
    obs.sources = Object.hasOwn(item.observed, 'city') ? [item.quote, windowQuote] : [windowQuote];
    candidate.observations = [obs];
    if ('status' in item) {
      const r = await run(item.quote);
      assert.deepEqual(r.effective.intents[0]?.inputs, {delivery: item.observed});
      assert.deepEqual(r.fieldResults, [{container: 'inputs', intentId: 'owner', field: 'delivery', path: '/delivery', status: 'present', trigger: 'selection', sourceRefs: obs.sources}]);
      assert.deepEqual(r.turn.clarificationResults, [{answerRef: association('paris').answerRef, status: item.status,
        ...(item.option ? {selectedOptionId: item.option} : {})}]);
      assert.deepEqual(r.turn.changes, []);
    } else await assert.rejects(run(item.quote), error('MODEL_OUTPUT_INVALID', '/observations/0/valueJson', 'SEMANTIC_INVARIANT'));
    assert.equal(f.calls(), calls + 1);
    assert.deepEqual(baseline.intents[0]?.inputs, {delivery: {window: 6}});
  });

  for (const [presence, withdrawn] of [['known', true], ['not_applicable', false], ['absent', false]] as const) {
    await t.test(`explicit ${withdrawn ? 'withdrawal' : presence} remains a conflict`, async () => {
      const calls = f.calls();
      candidate.answers = [association('paris')];
      candidate.observations = [observation('delivery', {window: 13}, 'a', 'inputs', presence, withdrawn)];
      await assert.rejects(run(), error('MODEL_OUTPUT_INVALID', '/observations/0', 'SEMANTIC_INVARIANT'));
      assert.equal(f.calls(), calls + 1);
    });
  }

  await t.test('an existing leaf needs current observation even when it matches the choice', async () => {
    const calls = f.calls();
    const prior = snapshot(existing('owner', {delivery: {city: 'Paris', window: 13}}));
    candidate.answers = [association('paris')];
    candidate.observations = [];
    const omitted = await run(matchedQuote, prior);
    assert.deepEqual(omitted.effective.intents[0]?.inputs, prior.intents[0]?.inputs);
    assert.deepEqual(omitted.turn.clarificationResults, [{answerRef: association('paris').answerRef, status: 'unresolved', selectedOptionId: 'paris'}]);
    candidate.observations = [{...observation('delivery', {city: 'Paris', window: 13}), sources: [matchedQuote, windowQuote]}];
    const confirmed = await run(matchedQuote, prior);
    assert.deepEqual(confirmed.effective.intents[0]?.inputs, prior.intents[0]?.inputs);
    assert.deepEqual(confirmed.turn.clarificationResults, [{answerRef: association('paris').answerRef, status: 'resolved', selectedOptionId: 'paris'}]);
    assert.equal(f.calls(), calls + 2);
  });
});

test('B2-R1 R03 merges equivalent frozen field questions and rejects conflicting repeats', async t => {
  const b = field('count', null);
  b.issue.code = 'FIELD_REQUIRED_MISSING';
  b.answerForm = {kind: 'choice', options: [{id: 'one', description: 'One', value: 1}]};
  const first: BoundDraft['issues'][number] = {key: 'first', ownerKey: null, code: b.issue.code, category: 'data', message: 'Choose count',
    fieldTarget: {container: 'facts', field: 'count', path: '/count'}, sources: [src], candidates: [{key: 'one', description: 'One', intentKey: null, sources: [src]}],
    questions: [{key: 'pick', question: 'Which count?', optionKeys: ['one']}], clarification: {target: {kind: 'field'}, questionKey: 'pick', binding: {scopeRef, ref: b.ref, revision: 1}}};
  const candidate = current(); candidate.issues = [first];
  const f = setup({schema: schema({count: number}, {required: ['count']})}, () => candidate);
  t.after(() => f.sdk.dispose());
  const request = {input: 'Choose a count', fields: 'all', clarification: withAnswers([b])};
  const single = await f.parse(request);
  assert.equal(single.issues[0]?.clarification?.basis, 'formal');
  const second = {...structuredClone(first), key: 'second'};
  candidate.issues.push(second);
  const duplicate = await f.parse(request);
  assert.equal(duplicate.issues.length, 1);
  assert.deepEqual(duplicate.issues[0]?.questions, [{question: 'Which count?', optionIds: ['one']}]);
  assert.deepEqual(duplicate.issues[0]?.candidates?.map(option => option.id), ['one']);
  assert.deepEqual(duplicate.issues[0]?.sourceRefs, [src]);
  assert.equal(duplicate.issues[0]?.clarification?.questionIndex, 0);
  second.questions.push({key: 'explain', question: 'What does this option mean?', optionKeys: ['one']});
  const withExplanation = (await f.parse(request)).issues[0]!;
  assert.equal(withExplanation.questions?.length, 2);
  assert.equal(withExplanation.questions?.[0]?.optionIds?.[0], 'one');
  assert.notEqual(withExplanation.questions?.[1]?.optionIds?.[0], 'one');
  assert.equal(withExplanation.candidates?.find(option => option.id === withExplanation.questions?.[1]?.optionIds?.[0])?.description, 'One');
  second.questions[0]!.question = 'Which other count?';
  await assert.rejects(f.parse(request), error('MODEL_OUTPUT_INVALID', '/issues/1/clarification/target', 'SEMANTIC_INVARIANT'));
  assert.equal(f.calls(), 4);
});

test('B2-R1 R04 rejects material-gap bindings without dispatch and accepts real business choices', async t => {
  const f = setup({}); t.after(() => f.sdk.dispose());
  const b: Binding = {...supplied('preferred'), issue: {category: 'missing', code: 'CONTEXT_INCOMPLETE'}, answerForm: {kind: 'choice', options: [{id: 'yes', description: 'Yes'}]}};
  const run = () => f.parse({clarification: withAnswers([b], choose(b.ref, 'yes'))});
  for (const code of ['CONTEXT_INCOMPLETE', 'PROCESSING_INCOMPLETE', 'MODEL_TIMEOUT', 'FIELD_VALIDATION_UNDETERMINED', 'FIELD_DEPENDENCY_MISSING', 'FIELD_APPLICABILITY_UNKNOWN']) {
    b.issue.code = code;
    await assert.rejects(run(), error('INPUT_INVALID', '/clarification/bindings/0/issue/code'));
  }
  b.issue.code = 'INTENT_INFORMATION_MISSING';
  assert.equal(answersOf(await run())[b.ref]?.status, 'resolved');
  assert.equal(f.calls(), 0);
});

test('B2 deadline covers actual local Worker work and rejects the whole result', async t => {
  const properties: JsonObject = Object.fromEntries(Array.from({length: 90}, (_, i) => ['field' + i, number]));
  const f = setup({schema: schema(properties, {additionalProperties: false}), timeoutMs: 50});
  t.after(() => f.sdk.dispose());
  const b = field('field0', null), request = {fields: 'all', clarification: withAnswers([b], value(b.ref, 3))};
  const real = Worker.prototype.postMessage;
  const posted = t.mock.method(Worker.prototype, 'postMessage', function (this: Worker, ...args: Parameters<typeof real>) {return real.apply(this, args);});
  await assert.rejects(f.parse(request), error('MODEL_TIMEOUT'));
  assert.equal(posted.mock.callCount(), 1);
  assert.equal(f.calls(), 0);
});

test('B2 in-flight Worker cancellation retains physical slot through termination and supports reuse', async t => {
  const f = setup({schema: schema({x: number}), limits: {maxConcurrentParses: 1}});
  const request = {fields: 'all', clarification: withAnswers([field('x', null)], value('x', 3))};
  const controller = new AbortController();
  const realTerminate = Worker.prototype.terminate;
  let release!: () => void;
  const barrier = new Promise<void>(resolve => {release = resolve;});
  t.after(async () => {release(); await f.sdk.dispose();});
  let terminations = 0;
  const mock = t.mock.method(Worker.prototype, 'terminate', async function (this: Worker, ...args: Parameters<typeof realTerminate>) {
    terminations++;
    const result = realTerminate.apply(this, args);
    await barrier;
    return result;
  });
  const pending = f.parse(request, {signal: controller.signal});
  controller.abort();
  await assert.rejects(pending, error('REQUEST_ABORTED'));
  assert.equal(terminations, 1);
  await assert.rejects(f.parse(request), error('RESOURCE_LIMIT'));
  release();
  mock.mock.restore();
  let result: BoundParseResult | undefined;
  for (let retry = 0; retry < 20 && !result; retry++) {
    try {result = await f.parse(request);} catch (cause) {error('RESOURCE_LIMIT')(cause); await delay(25);}
  }
  assert.ok(result);
  effect(result, 'x', 3, '/turn/facts/x');
  const closing = f.parse(request);
  const disposed = f.sdk.dispose();
  await assert.rejects(closing, error('INSTANCE_DISPOSED'));
  await disposed;
  await assert.rejects(f.parse(request), error('INSTANCE_DISPOSED'));
  assert.equal(f.calls(), 0);
});
