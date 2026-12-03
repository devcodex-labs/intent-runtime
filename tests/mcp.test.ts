import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { setTimeout as delay } from 'node:timers/promises';
import { Intent, INTENT_REQUEST_SCHEMA, INTENT_RESULT_SCHEMA, type IntentResult } from '../src/index.js';
import { createIntentMcpAdapter, type HostPrepareResult, type HostTask, type IntentMcpSession, type IntentMcpToolResult } from '../src/mcp/index.js';
import { draft, localOrderAnswer, observation, controlled, src } from './helpers.js';
import { ContractValidator } from '../src/internal/contracts.js';

const payload = <T>(r: IntentMcpToolResult | undefined): T => {assert(r); assert.equal(r.isError, false, r.content[0]?.text); assert.deepEqual(r.structuredContent, JSON.parse(r.content[0]!.text)); return r.structuredContent as unknown as T;};
const errorCode = (r: IntentMcpToolResult | undefined): string => {assert(r); assert.equal(r.isError, true); assert.equal('structuredContent' in r, false); return JSON.parse(r.content[0]!.text).error.code;};
async function prepare(s: IntentMcpSession, args: unknown = {input: 'query order 000123'}): Promise<HostTask> {return payload(await s.callTool('intent_runtime_prepare', args));}
const submit = (t: HostTask, text = JSON.stringify(draft())) => ({requestId: t.requestId, submissionToken: t.submissionToken, candidateText: text});

for (const version of ['2025-06-18', '2025-11-25', '2026-07-28'] as const) test('MCP executor envelope version ' + version + ', errors and unknown-tool fallback', async () => {
  const intent = new Intent({executor: controlled(() => draft())}); const adapter = createIntentMcpAdapter({instances: {main: intent}}), session = adapter.connect({protocolVersion: version});
  try {
    assert.deepEqual(adapter.tools.map(t => t.name), ['intent_runtime_parse']); const r = await session.callTool('intent_runtime_parse', {input: 'query'}); payload(r);
    assert.equal(Object.hasOwn(r!, 'resultType'), version === '2026-07-28');
    const bad = await session.callTool('intent_runtime_parse', {input: 'query', apiKey: 'caller-secret'}); assert.equal(errorCode(bad), 'INPUT_INVALID'); assert.equal(JSON.stringify(bad).includes('caller-secret'), false);
    assert.equal(await session.callTool('original_image_tool', {}), undefined); await session.close(); assert.equal(await session.callTool('original_image_tool', {}), undefined);
  } finally {await adapter.close(); await intent.dispose();}
});

test('Host uses the current candidate and real Validator while never invoking a configured executor', async () => {
  let calls = 0; const intent = new Intent({schema: {type: 'object', properties: {orderId: {type: 'string'}}}, executor: {id: 'must-not-run', async generate() {calls++; throw new Error('Unexpected model call');}}});
  const adapter = createIntentMcpAdapter({mode: 'host', instances: {orders: intent}}), s = adapter.connect({protocolVersion: '2026-07-28'});
  try {
    assert.deepEqual(adapter.tools.map(t => t.name), ['intent_runtime_prepare', 'intent_runtime_accept', 'intent_runtime_cancel']);
    const task = await prepare(s, {input: 'query order 000123', fields: ['orderId'], context: {agentState: {arbitrary: true}}, output: {diagnostics: true}});
    assert.equal(task.kind, 'model_task'); assert.equal(task.input.request && (task.input.request as any).context.agentState.arbitrary, true);
    const d = draft(); d.observations = [observation('orderId', '000123')];
    const r = payload<IntentResult>(await s.callTool('intent_runtime_accept', submit(task, JSON.stringify(d)))); assert.equal(r.effective.intents[0]!.inputs.orderId, '000123'); assert.equal(r.diagnostics!.modelCallCount, 0); assert.equal(calls, 0);
    const v = new ContractValidator(); try {assert(v.valid(adapter.tools[1]!.outputSchema, r)); assert(v.valid(adapter.tools[0]!.inputSchema, {input: 'next', baseline: r.effective, context: {free: {keys: true}}}));} finally {v.close();}
  } finally {await adapter.close(); await intent.dispose();}
});

test('Host correction preserves token, materials, capacity and does not call an executor', async () => {
  const intent = new Intent({limits: {maxConcurrentParses: 1}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    const task = await prepare(s); assert.equal(errorCode(await s.callTool('intent_runtime_prepare', {input: 'second'})), 'RESOURCE_LIMIT');
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, '{'))), 'MODEL_OUTPUT_INVALID');
    const result = payload<IntentResult>(await s.callTool('intent_runtime_accept', submit(task))); assert.equal(result.input, 'query order 000123');
    const next = await prepare(s); assert.notEqual(next.requestId, task.requestId);
  } finally {await a.close(); await intent.dispose();}
});

test('Host keeps the request correctable when a withdrawn prior intent is listed in relatedKeys', async () => {
  const intent = new Intent({limits: {maxConcurrentParses: 1}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    const first = payload<IntentResult>(await s.callTool('intent_runtime_accept', submit(await prepare(s))));
    const task = await prepare(s, {input: 'cancel that order query', baseline: first.effective});
    const d = draft(['old']); d.kind = 'withdrawal'; d.usedHistory = true; d.nodes = [];
    d.priorTargets = [{kind: 'intent', key: 'old', priorRef: {root: 'baseline', pointer: '/intents/0'}}];
    d.changes = [{operation: 'withdraw', effect: 'applied', targetKind: 'intent', targetKey: 'old', conditionKey: null, description: 'Withdraw the prior intent', sources: [src], deltaHints: []}];
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, JSON.stringify(d)))), 'MODEL_OUTPUT_INVALID');
    d.relatedKeys = []; const fixed = payload<IntentResult>(await s.callTool('intent_runtime_accept', submit(task, JSON.stringify(d)))); assert.equal(fixed.effective.intents.length, 0);
  } finally {await a.close(); await intent.dispose();}
});

test('Native and host waiting share one instance admission budget', async () => {
  const intent = new Intent({limits: {maxConcurrentParses: 1}, executor: controlled(() => draft())}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {const task = await prepare(s); await assert.rejects(intent.parse({input: 'native'}), {code: 'RESOURCE_LIMIT'}); payload(await s.callTool('intent_runtime_cancel', {requestId: task.requestId})); await intent.parse({input: 'native'});} finally {await a.close(); await intent.dispose();}
});

test('Host retains actual validation count when assembly rejects a correctable candidate', async () => {
  const intent = new Intent({schema: {type: 'object', properties: {x: {type: 'number'}}}, limits: {maxValidationChecks: 1}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    const task = await prepare(s, {input: 'x=1', fields: ['x']}); const bad = draft(); bad.observations = [observation('x', 1)]; bad.changes = [];
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, JSON.stringify(bad)))), 'MODEL_OUTPUT_INVALID');
    const fixed = draft(); fixed.observations = [observation('x', 1)]; const text = JSON.stringify(fixed);
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, text))), 'RESOURCE_LIMIT');
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, text))), 'RESOURCE_LIMIT');
  } finally {await a.close(); await intent.dispose();}
});

test('Host retains actual validation count even when the worker itself reports candidate failure', async () => {
  const intent = new Intent({schema: {type: 'object', properties: {x: {type: 'number'}}}, limits: {maxValidationChecks: 1}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    const task = await prepare(s, {input: 'x=1', fields: ['x']}); const bad = draft(); bad.observations = [observation('x', 1)];
    bad.issues = [{key: 'false-failure', ownerKey: 'a', fieldTarget: {container: 'inputs', field: 'x', path: '/x'}, category: 'data', code: 'FIELD_VALUE_INVALID', message: 'contradicts the supplied declaration', sources: [{root: 'input', pointer: ''}], candidates: [], questions: []}];
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, JSON.stringify(bad)))), 'MODEL_OUTPUT_INVALID');
    bad.issues = []; assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, JSON.stringify(bad)))), 'RESOURCE_LIMIT');
  } finally {await a.close(); await intent.dispose();}
});

test('Same host candidate concurrent submissions share one validation and exact completed reply', async () => {
  const intent = new Intent({schema: {type: 'object', properties: {x: {type: 'number'}}}, limits: {maxValidationChecks: 1}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    const task = await prepare(s, {input: 'x=1', fields: ['x']}); const d = draft(); d.observations = [observation('x', 1)]; const args = submit(task, JSON.stringify(d));
    const [first, second] = await Promise.all([s.callTool('intent_runtime_accept', args), s.callTool('intent_runtime_accept', args)]); payload(first); assert.deepEqual(first, second);
    const replay = await s.callTool('intent_runtime_accept', args, {signal: AbortSignal.abort()}); assert.deepEqual(replay, first);
    (first!.structuredContent!.effective as any).intents[0].goal = 'caller-mutated'; assert.deepEqual(await s.callTool('intent_runtime_accept', args), second);
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, JSON.stringify(draft())))), 'HOST_SUBMISSION_CONFLICT');
    await intent.dispose(); assert.deepEqual(await s.callTool('intent_runtime_accept', args), second);
  } finally {await a.close(); await intent.dispose();}
});

test('Different concurrent host submissions conflict without replacing the first result', async () => {
  const intent = new Intent({schema: {type: 'object', properties: {x: {type: 'number'}}}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    const task = await prepare(s, {input: 'x=1', fields: ['x']}); const d = draft(); d.observations = [observation('x', 1)]; const first = s.callTool('intent_runtime_accept', submit(task, JSON.stringify(d)));
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task))), 'HOST_SUBMISSION_CONFLICT'); payload(await first);
  } finally {await a.close(); await intent.dispose();}
});

test('Cross-session IDs and incorrect tokens never apply a supplied abort signal', async () => {
  const intent = new Intent({}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'}), other = a.connect({protocolVersion: '2025-11-25'});
  try {
    const task = await prepare(s); assert.equal(errorCode(await other.callTool('intent_runtime_accept', submit(task), {signal: AbortSignal.abort()})), 'HOST_REQUEST_NOT_FOUND');
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', {...submit(task), submissionToken: 'wrong'}, {signal: AbortSignal.abort()})), 'HOST_SUBMISSION_CONFLICT'); payload(await s.callTool('intent_runtime_accept', submit(task)));
  } finally {await a.close(); await intent.dispose();}
});

for (const [reason, code] of [['cancelled', 'REQUEST_ABORTED'], ['refusal', 'MODEL_REFUSED'], ['incomplete', 'MODEL_OUTPUT_INCOMPLETE']] as const) test('Host cancel ' + reason + ' is terminal and idempotent', async () => {
  const intent = new Intent({}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {const task = await prepare(s); assert.equal(payload<any>(await s.callTool('intent_runtime_cancel', {requestId: task.requestId, reason})).status, 'cancelled'); assert.equal(payload<any>(await s.callTool('intent_runtime_cancel', {requestId: task.requestId})).status, 'already_cancelled'); assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task))), code);} finally {await a.close(); await intent.dispose();}
});

test('Host positive deadline covers waiting; instance disposal ends a different waiting request', async () => {
  const timed = new Intent({timeoutMs: 10}), stable = new Intent({}); const a = createIntentMcpAdapter({mode: 'host', instances: {timed, stable}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {const t = await prepare(s, {input: 'query', instance: 'timed'}), u = await prepare(s, {input: 'query', instance: 'stable'}); await new Promise(r => setTimeout(r, 20)); assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(t))), 'MODEL_TIMEOUT'); await stable.dispose(); assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(u))), 'INSTANCE_DISPOSED');} finally {await a.close(); await timed.dispose(); await stable.dispose();}
});

test('Adapter-wide terminal record count spans sessions and never evicts active requests', async () => {
  const intent = new Intent({}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), first = a.connect({protocolVersion: '2025-11-25'}), other = a.connect({protocolVersion: '2025-11-25'});
  try {
    const active = await prepare(first), oldest = await prepare(first); payload(await first.callTool('intent_runtime_accept', submit(oldest)));
    for (let i = 0; i < 32; i++) {const task = await prepare(other); payload(await other.callTool('intent_runtime_accept', submit(task)));}
    assert.equal(errorCode(await first.callTool('intent_runtime_accept', submit(oldest))), 'HOST_REQUEST_NOT_FOUND'); payload(await first.callTool('intent_runtime_accept', submit(active)));
  } finally {await a.close(); await intent.dispose();}
});

test('Adapter-wide terminal byte limit evicts oldest replies before the count limit', async () => {
  const intent = new Intent({}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    const d = draft(); d.normalizedInput = 'x'.repeat(600000); const text = JSON.stringify(d), oldest = await prepare(s); payload(await s.callTool('intent_runtime_accept', submit(oldest, text)));
    let last: HostTask = oldest;
    for (let i = 0; i < 7; i++) {last = await prepare(s); payload(await s.callTool('intent_runtime_accept', submit(last, text)));}
    assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(oldest, text))), 'HOST_REQUEST_NOT_FOUND'); payload(await s.callTool('intent_runtime_accept', submit(last, text)));
  } finally {await a.close(); await intent.dispose();}
});

test('A completed reply larger than retention capacity is delivered once and not cached', async () => {
  const intent = new Intent({limits: {maxOutputBytes: 12582912}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {const task = await prepare(s); const d = draft(); d.normalizedInput = 'x'.repeat(4500000); const args = submit(task, JSON.stringify(d)); payload(await s.callTool('intent_runtime_accept', args)); assert.equal(errorCode(await s.callTool('intent_runtime_accept', args)), 'HOST_REQUEST_NOT_FOUND');} finally {await a.close(); await intent.dispose();}
});

test('Terminal replay retains exactly 8 MiB, rejects one extra byte, and evicts on aggregate overflow', async () => {
  const capacity = 8388608;
  const recordBytes = (task: HostTask, text: string, result: IntentResult): number => Buffer.byteLength(JSON.stringify({id: task.requestId, token: task.submissionToken, text, result, state: 'completed'}));
  const intent = new Intent({limits: {maxOutputBytes: 12582912}});
  const d = draft(); d.normalizedInput = 'x';
  const calibration = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), cs = calibration.connect({protocolVersion: '2025-11-25'});
  let baseBytes: number;
  try {
    const task = await prepare(cs, {input: 'q'}), text = JSON.stringify(d);
    baseBytes = recordBytes(task, text, payload<IntentResult>(await cs.callTool('intent_runtime_accept', submit(task, text))));
  } finally {await calibration.close();}
  try {
    for (const extra of [0, 1]) {
      const a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
      try {
        // Each ASCII byte in normalizedInput occurs in candidate and result;
        // request input adjusts parity and still goes through the real core.
        const inputExtra = (capacity + extra - baseBytes!) % 2;
        d.normalizedInput = 'x'.repeat(1 + (capacity + extra - baseBytes! - inputExtra) / 2);
        const task = await prepare(s, {input: 'q'.repeat(1 + inputExtra)}), text = JSON.stringify(d), args = submit(task, text);
        const result = payload<IntentResult>(await s.callTool('intent_runtime_accept', args));
        assert.equal(recordBytes(task, text, result), capacity + extra);
        if (extra) assert.equal(errorCode(await s.callTool('intent_runtime_accept', args)), 'HOST_REQUEST_NOT_FOUND');
        else {
          assert.deepEqual(payload(await s.callTool('intent_runtime_accept', args)), result);
          const small = await prepare(s);
          payload(await s.callTool('intent_runtime_accept', submit(small)));
          assert.equal(errorCode(await s.callTool('intent_runtime_accept', args)), 'HOST_REQUEST_NOT_FOUND');
          payload(await s.callTool('intent_runtime_accept', submit(small)));
        }
      } finally {await a.close();}
    }
  } finally {await intent.dispose();}
});

test('HostTask overflow and candidate overflow do not leak or refresh recognition slots', async () => {
  const small = new Intent({limits: {maxOutputBytes: 64, maxConcurrentParses: 1}}), stable = new Intent({limits: {maxConcurrentParses: 1}}), a = createIntentMcpAdapter({mode: 'host', instances: {small, stable}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {
    for (let i = 0; i < 2; i++) {const r = await s.callTool('intent_runtime_prepare', {input: 'query', instance: 'small'}); assert.equal(errorCode(r), 'RESOURCE_LIMIT'); assert.equal(JSON.parse(r!.content[0]!.text).error.details.limit, 'maxOutputBytes');}
    const task = await prepare(s, {input: 'query', instance: 'stable'}); assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task, ' '.repeat(1048577)))), 'RESOURCE_LIMIT');
    assert.equal(errorCode(await s.callTool('intent_runtime_prepare', {input: 'second', instance: 'stable'})), 'RESOURCE_LIMIT'); payload(await s.callTool('intent_runtime_accept', submit(task)));
  } finally {await a.close(); await small.dispose(); await stable.dispose();}
});

test('Session and adapter close end only owned work and leave the caller instance usable', async () => {
  const intent = new Intent({executor: controlled(() => draft())}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), first = a.connect({protocolVersion: '2025-11-25'}), other = a.connect({protocolVersion: '2025-11-25'});
  try {await prepare(first); const task = await prepare(other); await first.close(); payload(await other.callTool('intent_runtime_accept', submit(task))); await a.close(); await intent.parse({input: 'still usable'}); await a.close();} finally {await intent.dispose();}
});

test('A closed host session cannot replay a retained token and reports NOT_FOUND', async () => {
  const intent = new Intent({}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {const task = await prepare(s); payload(await s.callTool('intent_runtime_accept', submit(task))); await s.close(); assert.equal(errorCode(await s.callTool('intent_runtime_accept', submit(task))), 'HOST_REQUEST_NOT_FOUND'); assert.equal(errorCode(await s.callTool('intent_runtime_cancel', {requestId: task.requestId})), 'HOST_REQUEST_NOT_FOUND');} finally {await a.close(); await intent.dispose();}
});

test('Host preparation checks an explicit monotonic deadline before committing its reply', async () => {
  const intent = new Intent({timeoutMs: 1, limits: {maxConcurrentParses: 1}}), a = createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {for (let i = 0; i < 2; i++) assert.equal(errorCode(await s.callTool('intent_runtime_prepare', {input: 'query', context: {material: 'x'.repeat(800000)}})), 'MODEL_TIMEOUT');} finally {await a.close(); await intent.dispose();}
});

test('MCP selection and configuration are exact, with no guessed default instance', async () => {
  const intent = new Intent({executor: controlled(() => draft())}), a = createIntentMcpAdapter({toolPrefix: 'orders_', instances: {default: intent, another: intent}}), s = a.connect({protocolVersion: '2025-11-25'});
  try {assert.equal(await s.callTool('intent_runtime_parse', {}), undefined); assert.equal(errorCode(await s.callTool('orders_intent_runtime_parse', {input: 'query'})), 'INPUT_INVALID'); payload(await s.callTool('orders_intent_runtime_parse', {input: 'query', instance: 'default'})); assert.throws(() => a.connect({protocolVersion: 'unknown'} as any), {code: 'CONFIG_INVALID', stage: 'transport'}); assert.throws(() => a.connect({} as any), {code: 'CONFIG_INVALID'});} finally {await a.close(); await intent.dispose();}
});

test('MCP rejects empty, reserved, unsafe and disposed instances without discovery', async () => {
  const intent = new Intent({});
  try {assert.throws(() => createIntentMcpAdapter({instances: {main: intent}}), {code: 'EXECUTOR_NOT_CONFIGURED'}); for (const name of ['constructor', 'x/y']) assert.throws(() => createIntentMcpAdapter({mode: 'host', instances: {[name]: intent}}), {code: 'CONFIG_INVALID'}); assert.throws(() => createIntentMcpAdapter({mode: 'host', instances: {}}), {code: 'CONFIG_INVALID'}); await intent.dispose(); assert.throws(() => createIntentMcpAdapter({mode: 'host', instances: {main: intent}}), {code: 'INSTANCE_DISPOSED'});} finally {await intent.dispose();}
});


test('Current generated request, result and host prepare agree on both branches', async t => {
  const validator = new ContractValidator();
  const sdk = new Intent({schema: {type: 'object', properties: {orderId: {type: 'string'}}}});
  const adapter = createIntentMcpAdapter({mode: 'host', instances: {orders: sdk}});
  t.after(async () => {validator.close(); await adapter.close(); await sdk.dispose();});
  const session = adapter.connect({protocolVersion: '2026-07-28'});
  const request = localOrderAnswer();
  assert(validator.valid(INTENT_REQUEST_SCHEMA, request));
  assert(validator.valid(INTENT_REQUEST_SCHEMA, {input: 'Query', context: {arbitrary: {data: [1, null]}}}));
  assert(validator.valid(adapter.tools[0]!.inputSchema, {...request, instance: 'orders'}));
  for (const invalid of [{}, {...request, input: ' '}, {...request, input: null}, {...request, clarification: {...request.clarification, responses: []}},
    {...request, clarification: {...request.clarification, responses: [{kind: 'input', ref: 'record', revision: 1}]}},
    {...request, clarification: {...request.clarification, scopeRef: ''}},
    {...request, clarification: {...request.clarification, responses: [{kind: 'value', ref: 'record', revision: 0, value: '000123'}]}},
    {...request, clarification: {...request.clarification, bindings: [{...request.clarification.bindings[0], revision: 1.5}]}}]) {
    assert(!validator.valid(INTENT_REQUEST_SCHEMA, invalid));
    assert(!validator.valid(adapter.tools[0]!.inputSchema, invalid));
    assert.equal(errorCode(await session.callTool('intent_runtime_prepare', invalid)), 'INPUT_INVALID');
  }
  assert(!validator.valid(adapter.tools[0]!.inputSchema, {...request, instance: 'foreign'}));
  const local = payload<HostPrepareResult>(await session.callTool('intent_runtime_prepare', request));
  assert.equal(local.kind, 'local_result'); if (local.kind !== 'local_result') return;
  assert(validator.valid(adapter.tools[0]!.outputSchema, local));
  assert(validator.valid(INTENT_RESULT_SCHEMA, local.result));
  assert(!validator.valid(INTENT_RESULT_SCHEMA, {...local.result, input: ''}));
  assert(!validator.valid(INTENT_RESULT_SCHEMA, {...local.result, turn: {...local.result.turn, normalizedInput: ''}}));
  assert(!validator.valid(adapter.tools[1]!.outputSchema, local.result));
  assert.equal(local.result.turn.clarificationResults[0]?.fieldEffect?.valuePointer, '/turn/facts/orderId');
  assert.equal(errorCode(await session.callTool('intent_runtime_cancel', {requestId: 'record'})), 'HOST_REQUEST_NOT_FOUND');
  const text = await prepare(session);
  assert(validator.valid(adapter.tools[0]!.outputSchema, text));
});

for (const stop of ['abort', 'session', 'adapter'] as const) test('Host local Worker keeps its physical slot until termination after ' + stop, async t => {
  const sdk = new Intent({schema: {type: 'object', properties: {orderId: {type: 'string'}}},
    limits: {maxConcurrentParses: 1}});
  const adapter = createIntentMcpAdapter({mode: 'host', instances: {main: sdk}});
  const s = adapter.connect({protocolVersion: '2026-07-28'}), control = new AbortController();
  let release!: () => void;
  const barrier = new Promise<void>(resolve => {release = resolve;});
  t.after(async () => {release(); await adapter.close(); await sdk.dispose();});
  let posted!: () => void;
  const started = new Promise<void>(resolve => {posted = resolve;});
  const realPost = Worker.prototype.postMessage, realTerminate = Worker.prototype.terminate;
  t.mock.method(Worker.prototype, 'postMessage', function (this: Worker, ...args: Parameters<typeof realPost>) {
    realPost.apply(this, args); posted();
  });
  const stopped = t.mock.method(Worker.prototype, 'terminate', async function (this: Worker, ...args: Parameters<typeof realTerminate>) {
    const result = realTerminate.apply(this, args);
    await barrier;
    return result;
  });
  const request = localOrderAnswer();
  const pending = s.callTool('intent_runtime_prepare', request, {signal: control.signal});
  await started;
  if (stop === 'abort') control.abort();
  else if (stop === 'session') await s.close();
  else await adapter.close();
  assert.equal(errorCode(await pending), 'REQUEST_ABORTED');
  assert.equal(stopped.mock.callCount(), 1);
  await assert.rejects(sdk.parse(request), {code: 'RESOURCE_LIMIT'});
  release(); stopped.mock.restore();
  let recovered;
  for (let retry = 0; retry < 20 && !recovered; retry++) {
    try {recovered = await sdk.parse(request);}
    catch (cause) {assert.equal((cause as {code: string}).code, 'RESOURCE_LIMIT'); await delay(25);}
  }
  assert.equal(recovered?.turn.facts.orderId, '000123');
});


test('Host local output charges its transport result against the shared output limit', async t => {
  const schema = {type: 'object' as const, properties: {orderId: {type: 'string' as const}}};
  const {output: _output, ...request} = localOrderAnswer();
  const native = new Intent({schema});
  t.after(() => native.dispose());
  const result = await native.parse(request);
  const maxOutputBytes = Buffer.byteLength(JSON.stringify(result));
  const sdk = new Intent({schema, limits: {maxOutputBytes, maxConcurrentParses: 1}});
  const adapter = createIntentMcpAdapter({mode: 'host', instances: {main: sdk}});
  t.after(async () => {await adapter.close(); await sdk.dispose();});
  const s = adapter.connect({protocolVersion: '2026-07-28'});
  const reply = await s.callTool('intent_runtime_prepare', request);
  assert.equal(errorCode(reply), 'RESOURCE_LIMIT');
  const {error} = JSON.parse(reply!.content[0]!.text);
  assert.equal(error.stage, 'output');
  assert.equal(error.details.limit, 'maxOutputBytes');
  assert.deepEqual(await sdk.parse(request), result);
});
