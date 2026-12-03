import { performance } from 'node:perf_hooks';
import { validLanguage, validReferenceTime } from './language/validate.js';
import { validateSemantics } from './core/semantics.js';
import type { IntentConfig, IntentLimits, IntentOutputOptions, IntentParseRequest, IntentParseOptions, IntentResult, ModelExecutor, ModelReply, JsonObject } from './contracts/public.js';
import { IntentError, fail, violation } from './contracts/errors.js';
import { BASELINE_SCHEMA, CANDIDATE_SCHEMA, INTENT_RESULT_SCHEMA } from './contracts/generated.js';
import { cloneJson, decodeJson, measure, plain, snapshot } from './internal/json.js';
import { schemaSnapshot } from './schema/snapshot.js';
import { Definition } from './schema/compile.js';
import { ValidationBudget } from './schema/validate.js';
import { ValidationRunner } from './schema/runner.js';
import { ContractValidator } from './internal/contracts.js';
import { assemble } from './core/assemble.js';
import { invariants } from './core/invariants.js';
import type { CandidateDraft } from './model/candidate.js';
import { intentAccess, type RecognitionLease } from './core/access.js';
import { INSTRUCTIONS } from './model/instructions.js';
import { BOUND_CANDIDATE_SCHEMA, BOUND_TEXT_RESULT_SCHEMA, CLARIFICATION_CANDIDATE_SCHEMA, CLARIFICATION_RESULT_SCHEMA, LOCAL_ANSWER_RESULT_SCHEMA } from './contracts/clarification-schema.js';
import type { BoundDraft, BoundIntentResult, BoundParseRequest, BoundParseResult, VerifiedBinding } from './contracts/clarification.js';
import {prepareAnswers, type PreparedAnswers} from './core/bindings.js';
import {linkAnswers, textResult} from './core/answer-links.js';
import {localResult, localScopes, outputIndex} from './core/answer-results.js';

const CLARIFICATION_INSTRUCTIONS = INSTRUCTIONS + `
Give each issue question a temporary key local to that issue. Leave clarification absent on explanatory or unbound questions. For a single concrete question, point to its local questionKey and target. A field target uses the issue's existing fieldTarget and ownerKey. Reference, facet and constraint targets must identify existing objects; proposedValue may name a real unresolved value for an intent, constraint or the request root. Use an empty optionKeys array for an open question. Cite real material in the issue's sources. Use a binding only if its exact tuple is available; a supplied target provides no label. Do not provide a basis, stable target identity, authorization or final question index.`;
const ANSWER_INSTRUCTIONS = CLARIFICATION_INSTRUCTIONS + `
Use answers only to associate responses in request.clarification with this turn. An answerRef is the exact scopeRef, ref and revision with kind answer. For a field give the matching draft ownerKey, container and field. For a sufficient input response give an interpretation supported by current input sources, with the exact optionId for a choice. Omit the association when the input is insufficient. Do not associate a decline. Do not supply a structured answer value, receipt, pointer or status. An answerRef is never a source for a Change or other semantic object.`;

export const DEFAULT_LIMITS: Readonly<IntentLimits> = Object.freeze({maxInputBytes: 65536, maxContextBytes: 1048576, maxBaselineBytes: 1048576, maxSchemaBytes: 262144, maxRequestBytes: 3145728, maxOutputBytes: 1048576, maxDepth: 64, maxConcurrentParses: 8, maxValidationChecks: 256});
const OUTPUT = Object.freeze({suggestions: false, evidence: false, diagnostics: false, extensions: false});
type Job = {controller: AbortController; logicalDone: boolean; physicalCount: number};
type Frozen = {input: {request: Record<string, unknown>}; clarificationBindings?: readonly VerifiedBinding[];
  selected: string[]; flags: Required<IntentOutputOptions>; hasInput: boolean};
type Lifetime = {
  signal: AbortSignal; alive(): void; closed(): boolean; close(): void; abort(error: IntentError): void;
  hold<T>(work: () => Promise<T>): Promise<T>; terminated: Promise<IntentError>; started: number; budget: ValidationBudget;
};
async function jobResult<T>(work: Promise<T>, terminated: Promise<IntentError>): Promise<T> {
  try {return await Promise.race([work, terminated.then(error => {throw error;})]);}
  catch (cause) {if (cause instanceof IntentError) throw cause; throw new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'output', cause});}
}
function dataKeys(input: unknown, allowed: string[], code: 'CONFIG_INVALID' | 'INPUT_INVALID'): Record<string, unknown> {
  if (!plain(input)) return fail(code);
  const data: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== 'string' || !allowed.includes(key) || !d || !('value' in d) || !d.enumerable) return fail(code);
    if (d.value !== undefined) data[key] = d.value;
  }
  return data;
}
function outputFlags(value: unknown, defaults: Required<IntentOutputOptions> = OUTPUT): Required<IntentOutputOptions> {
  if (value === undefined) return {...defaults};
  const values = dataKeys(value, Object.keys(OUTPUT), 'INPUT_INVALID');
  if (Object.values(values).some(v => typeof v !== 'boolean')) fail('INPUT_INVALID');
  return {...defaults, ...values};
}
export class Intent {
  private disposed = false;
  private disposal: Promise<void> | undefined;
  private readonly limits: IntentLimits;
  private readonly timeoutMs: number;
  private readonly output: Required<IntentOutputOptions>;
  private readonly executor?: ModelExecutor;
  private readonly schema?: Definition;
  private readonly extension?: Definition;
  private readonly staticMaterials: JsonObject;
  private readonly runner = new ValidationRunner();
  private readonly contracts = new ContractValidator();
  private readonly jobs = new Set<Job>();
  constructor(config: IntentConfig) {
    const data = dataKeys(config, ['language', 'executor', 'schema', 'extensionSchema', 'semantics', 'timeoutMs', 'limits', 'defaultOutput'], 'CONFIG_INVALID');
    const limits = data.limits === undefined ? {} : dataKeys(data.limits, Object.keys(DEFAULT_LIMITS), 'CONFIG_INVALID');
    this.limits = {...DEFAULT_LIMITS, ...limits};
    if (Object.values(this.limits).some(v => !Number.isSafeInteger(v) || v <= 0)) fail('CONFIG_INVALID');
    this.timeoutMs = (data.timeoutMs === undefined ? 0 : data.timeoutMs) as number;
    if (!Number.isSafeInteger(this.timeoutMs) || this.timeoutMs < 0 || this.timeoutMs > 2147483647) fail('CONFIG_INVALID');
    const language = data.language === undefined ? 'en' : data.language;
    if (!validLanguage(language)) fail('CONFIG_INVALID');
    try { this.output = outputFlags(data.defaultOutput); } catch (cause) {throw new IntentError('CONFIG_INVALID', {stage: 'config', cause});}
    if (data.executor !== undefined) {
      const executor = data.executor as ModelExecutor;
      if (!executor || typeof executor.id !== 'string' || !executor.id.trim() || typeof executor.generate !== 'function') fail('CONFIG_INVALID');
      this.executor = {id: executor.id, generate: executor.generate.bind(executor)};
    }
    const rawSchema = data.schema === undefined ? undefined : schemaSnapshot(config.schema!, this.limits.maxSchemaBytes, this.limits.maxDepth);
    const rawExtension = data.extensionSchema === undefined ? undefined : schemaSnapshot(config.extensionSchema!, this.limits.maxSchemaBytes, this.limits.maxDepth, '/extensionSchema');
    this.staticMaterials = {language, ...(rawSchema ? {schema: rawSchema} : {}), ...(rawExtension ? {extensionSchema: rawExtension} : {})};
    if (data.semantics !== undefined) {
      const semantics = snapshot(data.semantics as JsonObject, {maxBytes: this.limits.maxRequestBytes, maxDepth: this.limits.maxDepth, limit: 'maxRequestBytes', stage: 'config', invalid: 'CONFIG_INVALID', path: '/materials'});
      validateSemantics(semantics); this.staticMaterials.semantics = semantics;
    }
    measure(this.staticMaterials, {maxBytes: this.limits.maxRequestBytes, maxDepth: this.limits.maxDepth, limit: 'maxRequestBytes', stage: 'config', invalid: 'CONFIG_INVALID', path: '/materials'});
    if (rawSchema) this.schema = new Definition(rawSchema, this.limits.maxSchemaBytes, this.limits.maxDepth);
    if (rawExtension) this.extension = new Definition(rawExtension, this.limits.maxSchemaBytes, this.limits.maxDepth);
    if (this.extension?.fields.some(f => this.schema?.fields.includes(f))) fail('CONFIG_INVALID');
    intentAccess.set(this, {
      assertAvailable: executor => {if (this.disposed) fail('INSTANCE_DISPOSED'); if (executor && !this.executor) fail('EXECUTOR_NOT_CONFIGURED');},
      prepare: (request, options) => this.#prepare(request, options, false),
      parseClarification: (request, bindings, options) => this.#recognize(request, options, bindings),
      parseBound: (request, options) => this.#parseBound(request, options),
    });
  }
  async parse(request: IntentParseRequest, options: IntentParseOptions = {}): Promise<IntentResult> {
    return this.#recognize(request, options);
  }
  async #recognize(request: IntentParseRequest, options: IntentParseOptions = {}, bindings?: readonly VerifiedBinding[]): Promise<BoundIntentResult> {
    return this.#dispatch(this.#prepare(request, options, true, bindings));
  }
  async #dispatch<T extends BoundIntentResult>(lease: RecognitionLease<T>, preflight?: () => Promise<unknown>): Promise<T> {
    const work = lease.hold(async () => {
      lease.assertActive();
      if (preflight) {await preflight(); lease.assertActive();}
      let reply: ModelReply;
      try {reply = await this.executor!.generate(lease.request);}
      catch (cause) {
        lease.assertActive();
        // API adapters validate their wire candidate before returning ModelReply.
        // Keep these bounded diagnostics at their original layer instead of
        // misclassifying a candidate/configuration error as a transport failure.
        if (cause instanceof IntentError && (cause.stage === 'validation' && ['MODEL_OUTPUT_INVALID', 'RESOURCE_LIMIT'].includes(cause.code) || cause.stage === 'config' && cause.code === 'CONFIG_INVALID')) throw new IntentError(cause.code, {stage: cause.stage, ...(cause.details ? {details: cause.details} : {}), cause});
        if (cause instanceof IntentError && cause.code === 'RESOURCE_LIMIT' && cause.stage === 'model') throw new IntentError('RESOURCE_LIMIT', {stage: 'model', ...(cause.details ? {details: cause.details} : {}), cause});
        if (cause instanceof IntentError && ['MODEL_AUTH_FAILED', 'MODEL_RATE_LIMITED', 'MODEL_TIMEOUT', 'MODEL_REQUEST_FAILED', 'MODEL_REFUSED', 'MODEL_OUTPUT_INCOMPLETE'].includes(cause.code)) throw new IntentError(cause.code, {stage: 'model', cause});
        throw new IntentError('MODEL_REQUEST_FAILED');
      }
      lease.assertActive();
      if (reply?.outcome === 'refusal') fail('MODEL_REFUSED'); if (reply?.outcome === 'incomplete') fail('MODEL_OUTPUT_INCOMPLETE');
      if (reply?.outcome !== 'complete' || typeof reply.text !== 'string') violation();
      return lease.accept(reply.text);
    });
    try {return await jobResult(work, lease.terminated);}
    finally {lease.close();}
  }
  #signal(options: IntentParseOptions): AbortSignal | undefined {
    if (this.disposed) fail('INSTANCE_DISPOSED');
    const opt = dataKeys(options, ['signal'], 'INPUT_INVALID');
    if (opt.signal !== undefined && !(opt.signal instanceof AbortSignal)) fail('INPUT_INVALID');
    return opt.signal as AbortSignal | undefined;
  }
  #freeze(request: IntentParseRequest | BoundParseRequest, bindings?: readonly VerifiedBinding[], bound = false): Frozen {
    const raw = dataKeys(request, ['input', 'fields', 'context', 'baseline', 'referenceTime', 'output', ...(bound ? ['clarification'] : [])], 'INPUT_INVALID');
    const hasInput = !bound || Object.hasOwn(request, 'input');
    if (hasInput && (typeof raw.input !== 'string' || !raw.input.trim())) fail('INPUT_INVALID', 'input', '/input');
    const inputBytes = typeof raw.input === 'string' ? Buffer.byteLength(raw.input) : 0;
    if (inputBytes > this.limits.maxInputBytes) throw new IntentError('RESOURCE_LIMIT', {stage: 'input', details: {limit: 'maxInputBytes', allowed: this.limits.maxInputBytes, observed: inputBytes, unit: 'bytes', path: '/input'}});
    for (const [key, limit] of [['context', 'maxContextBytes'], ['baseline', 'maxBaselineBytes']] as const) if (raw[key] !== undefined) {
      if (!plain(raw[key])) fail('INPUT_INVALID', 'input', '/' + key);
      measure(raw[key], {maxBytes: this.limits[limit], maxDepth: this.limits.maxDepth, limit, stage: 'input', path: '/' + key});
    }
    if (raw.baseline !== undefined && !this.contracts.valid(BASELINE_SCHEMA, raw.baseline)) fail('INPUT_INVALID', 'input', '/baseline');
    if (raw.referenceTime !== undefined && !validReferenceTime(raw.referenceTime)) fail('INPUT_INVALID', 'input', '/referenceTime');
    if (raw.fields !== undefined && raw.fields !== 'all') measure(raw.fields, {maxBytes: this.limits.maxRequestBytes, maxDepth: this.limits.maxDepth, limit: 'maxRequestBytes', stage: 'input'});
    if (raw.fields !== undefined && raw.fields !== 'all' && (!Array.isArray(raw.fields) || raw.fields.some(f => typeof f !== 'string'))) fail('INPUT_INVALID', 'input', '/fields');
    if ((raw.fields === 'all' || Array.isArray(raw.fields) && raw.fields.length) && !this.schema) fail('SCHEMA_NOT_CONFIGURED', 'input', '/schema');
    const selected = raw.fields === 'all' ? this.schema!.fields : [...new Set(raw.fields as string[] ?? [])];
    for (const field of selected) if (!this.schema!.fields.includes(field)) fail('FIELD_UNKNOWN', 'input', '/fields');
    const flags = outputFlags(raw.output, this.output);
    if (flags.extensions && !this.extension) fail('SCHEMA_NOT_CONFIGURED', 'input', '/extensionSchema');
    const combinedRequest: Record<string, unknown> = {...raw, fields: raw.fields ?? [], output: flags};
    const full = {...this.staticMaterials, request: combinedRequest};
    const {clarificationBindings, ...input} = snapshot({...full, ...(bindings ? {clarificationBindings: bindings} : {})}, {maxBytes: this.limits.maxRequestBytes, maxDepth: this.limits.maxDepth, limit: 'maxRequestBytes', stage: 'input', path: '/materials'});
    return {input, ...(clarificationBindings ? {clarificationBindings} : {}), selected, flags, hasInput};
  }
  #start(signal: AbortSignal | undefined): Lifetime {
    if (signal?.aborted) fail('REQUEST_ABORTED');
    if (this.jobs.size >= this.limits.maxConcurrentParses) throw new IntentError('RESOURCE_LIMIT', {details: {limit: 'maxConcurrentParses', allowed: this.limits.maxConcurrentParses, observed: this.jobs.size + 1, unit: 'calls'}});
    const job: Job = {controller: new AbortController(), logicalDone: false, physicalCount: 0}; this.jobs.add(job);
    const release = () => {if (job.logicalDone && !job.physicalCount) this.jobs.delete(job);};
    let resolveTerminal!: (e: IntentError) => void;
    const terminated = new Promise<IntentError>(resolve => {resolveTerminal = resolve;});
    const onAbort = () => job.controller.abort(new IntentError('REQUEST_ABORTED'));
    const cleanup = () => {clearTimeout(timer); signal?.removeEventListener('abort', onAbort); job.controller.signal.removeEventListener('abort', onStop); job.logicalDone = true; release();};
    const onStop = () => {resolveTerminal(job.controller.signal.reason as IntentError); cleanup();};
    job.controller.signal.addEventListener('abort', onStop, {once: true});
    signal?.addEventListener('abort', onAbort, {once: true});
    const timer = this.timeoutMs ? setTimeout(() => job.controller.abort(new IntentError('MODEL_TIMEOUT')), this.timeoutMs) : undefined;
    const started = performance.now(), deadline = this.timeoutMs ? started + this.timeoutMs : Infinity, budget = new ValidationBudget(this.limits.maxValidationChecks);
    const alive = () => {
      // Timers cannot fire while same-thread executor/assembly work is running.
      // Check the explicit monotonic deadline at stage/commit boundaries too.
      if (!job.controller.signal.aborted && performance.now() >= deadline) job.controller.abort(new IntentError('MODEL_TIMEOUT'));
      if (job.controller.signal.aborted) throw job.controller.signal.reason;
    };
    const hold = async <T>(work: () => Promise<T>): Promise<T> => {
      job.physicalCount++;
      try {return await work();} finally {job.physicalCount--; release();}
    };
    return {signal: job.controller.signal, alive, closed: () => job.logicalDone, close: cleanup,
      abort: error => {if (!job.logicalDone) job.controller.abort(error);}, hold, terminated, started, budget};
  }
  #prepare(request: IntentParseRequest, options: IntentParseOptions = {}, executor = false, bindings?: readonly VerifiedBinding[]) {
    const signal = this.#signal(options);
    const frozen = this.#freeze(request, bindings);
    if (executor && !this.executor) fail('EXECUTOR_NOT_CONFIGURED');
    return this.#recognition(frozen, this.#start(signal), executor);
  }
  #worker(life: Lifetime) {
    return {...(this.schema ? {schema: this.schema.declaration} : {}), ...(this.extension ? {extension: this.extension.declaration} : {}),
      maxSchemaBytes: this.limits.maxSchemaBytes, maxDepth: this.limits.maxDepth, maxChecks: life.budget.max, used: life.budget.used};
  }
  #coordinateSelected(selected: string[], flags: Required<IntentOutputOptions>) {
    return ({container, field}: {container: string; field: string}) => container === 'extensions' ? flags.extensions && Boolean(this.extension?.fields.includes(field)) : selected.includes(field);
  }
  async #parseBound(request: BoundParseRequest, options: IntentParseOptions = {}): Promise<BoundParseResult> {
    const signal = this.#signal(options);
    const frozen = this.#freeze(request, undefined, true);
    const life = this.#start(signal);
    try {
      const prepared = prepareAnswers(frozen.input.request, frozen.hasInput);
      const worker = () => this.#worker(life);
      const {coordinates, knownNulls} = prepared;
      const preflightRequired = coordinates.length || knownNulls.length;
      const settle = (local: ReturnType<typeof localScopes>) => this.runner.run({...worker(), local, coordinates, knownNulls}, life.signal, used => {life.budget.used = used;});
      const select = this.#coordinateSelected(frozen.selected, frozen.flags);
      if (frozen.hasInput) {
        if (!this.executor) fail('EXECUTOR_NOT_CONFIGURED');
        const lease = this.#recognition(frozen, life, true, prepared);
        const preflight = preflightRequired ? () => settle([]) : undefined;
        return await this.#dispatch(lease, preflight) as BoundParseResult;
      }
      return await jobResult(life.hold(async () => {
        life.alive();
        const baseline = frozen.input.request.baseline as IntentParseRequest['baseline'];
        const local = localScopes(prepared, select);
        const checked = local.length || preflightRequired ? await settle(local) : undefined;
        life.alive();
        const result = localResult(baseline, checked?.local ?? [], prepared);
        if (frozen.flags.suggestions) result.suggestions = [];
        if (frozen.flags.evidence) result.evidence = [];
        if (frozen.flags.diagnostics) result.diagnostics = {durationMs: performance.now() - life.started, modelCallCount: 0};
        this.#measureOutput(result);
        outputIndex(result.effective);
        if (!this.contracts.valid(LOCAL_ANSWER_RESULT_SCHEMA, result)) fail('INTERNAL_PROCESSING_FAILED', 'output');
        life.alive();
        return result;
      }), life.terminated);
    } finally {life.close();}
  }
  #measureOutput(result: unknown) {
    measure(result, {maxBytes: this.limits.maxOutputBytes, maxDepth: this.limits.maxDepth, limit: 'maxOutputBytes', stage: 'output'});
  }
  #recognition(frozen: Frozen, life: Lifetime, executor: boolean, prepared?: PreparedAnswers): RecognitionLease<BoundIntentResult> {
    const {input, selected, flags} = frozen;
    const clarificationBindings = prepared?.bindings ?? frozen.clarificationBindings;
    const candidateSchema = prepared ? BOUND_CANDIDATE_SCHEMA : clarificationBindings ? CLARIFICATION_CANDIDATE_SCHEMA : CANDIDATE_SCHEMA;
    const resultSchema = prepared ? BOUND_TEXT_RESULT_SCHEMA : clarificationBindings ? CLARIFICATION_RESULT_SCHEMA : INTENT_RESULT_SCHEMA;
    const {alive, hold, terminated, started, budget} = life;
    const validate = async (text: string): Promise<BoundIntentResult> => {
      alive();
      if (life.closed()) fail('HOST_SUBMISSION_CONFLICT', 'transport');
      if (typeof text !== 'string') violation();
      const bytes = Buffer.byteLength(text); if (bytes > this.limits.maxOutputBytes) throw new IntentError('RESOURCE_LIMIT', {stage: 'validation', details: {limit: 'maxOutputBytes', allowed: this.limits.maxOutputBytes, observed: bytes, unit: 'bytes'}});
      if (!text.trim()) violation();
      let decoded; try { decoded = decodeJson(text, this.limits.maxDepth); } catch (cause) { if (cause instanceof IntentError) throw cause; return violation(); }
      measure(decoded, {maxBytes: this.limits.maxOutputBytes, maxDepth: this.limits.maxDepth, limit: 'maxOutputBytes', stage: 'validation', invalid: 'MODEL_OUTPUT_INVALID'});
      this.contracts.candidate(candidateSchema, decoded); const draft = decoded as unknown as CandidateDraft;
      if (Object.values(draft.messages).some(v => !v.trim())) violation('/messages', 'STRUCTURE');
      const materials = {...this.staticMaterials, ...input.request}; delete (materials as Record<string, unknown>).language;
      const links = prepared && linkAnswers(draft as BoundDraft, prepared, materials, this.#coordinateSelected(selected, flags), this.limits.maxDepth);
      const answerValues = links ? [...links.values()].flatMap(link => link.field ? [link.field] : []) : [];
      const needsValidation = selected.length || flags.extensions || draft.observations.length || draft.issues.some(q => q.fieldTarget || q.code.startsWith('FIELD_')) || draft.constraints.some(c => c.expressionJson !== null) || draft.nodes.some(n => n.priorRef) || input.request.baseline !== undefined;
      const checked = needsValidation ? await this.runner.run({draft, materials, ...this.#worker(life), selection: selected, extensions: flags.extensions, maxBytes: this.limits.maxOutputBytes, ...(clarificationBindings ? {clarification: true} : {}), ...(answerValues.length ? {answerValues} : {})}, life.signal, used => {budget.used = used;}) : {values: [], issues: [], used: 0, expressions: [], inputPaths: []}; alive();
      budget.used = checked.used;
      const assembled = assemble(draft, materials, checked.values, checked.issues, flags, {expressions: new Map(checked.expressions.map(e => [e.key, e.value])), inputPaths: new Set(checked.inputPaths), maxBytes: this.limits.maxOutputBytes, maxDepth: this.limits.maxDepth, ...(clarificationBindings ? {clarificationBindings} : {})});
      const result = prepared && links ? textResult(assembled, prepared, links, input.request.baseline as IntentParseRequest['baseline']) : assembled;
      if (flags.diagnostics) result.diagnostics = {durationMs: performance.now() - started, modelCallCount: executor ? 1 : 0};
      this.#measureOutput(result);
      invariants(result, draft);
      if (!this.contracts.valid(resultSchema, result)) throw new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'output'});
      alive(); return result;
    };
    const accept = (text: string): Promise<BoundIntentResult> => jobResult(hold(() => validate(text)), terminated);
    return {
      request: {instructions: prepared ? ANSWER_INSTRUCTIONS : clarificationBindings ? CLARIFICATION_INSTRUCTIONS : INSTRUCTIONS, input: cloneJson(input) as unknown as JsonObject, outputSchema: cloneJson(candidateSchema), signal: life.signal},
      terminated, accept, hold,
      close: life.close,
      abort: life.abort,
      assertActive: alive,
      measureTask: value => {alive(); measure(value, {maxBytes: this.limits.maxOutputBytes, maxDepth: this.limits.maxDepth, limit: 'maxOutputBytes', stage: 'output'}); alive();},
    };
  }
  async dispose(): Promise<void> {
    if (this.disposed) return this.disposal; this.disposed = true;
    for (const job of this.jobs) job.controller.abort(new IntentError('INSTANCE_DISPOSED'));
    this.disposal = this.runner.close(); this.contracts.close();
    await this.disposal;
  }
}
