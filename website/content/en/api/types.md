<span id="完整-typescript-类型" aria-hidden="true"></span>

# TypeScript types

These are the SDK's public declarations. See configuration and API pages for defaults, runtime behavior, and recovery. Root, model API, and MCP types come from their respective export paths.

| Object to type | Declaration | Behavior |
|---|---|---|
| Instance, request, result | [IntentConfig / IntentParseRequest / IntentResult](#native-results-and-errors) | [Native API](/api/intent), [Response](/api/response) |
| Context and business values | [JsonObject / JsonValue](#native-results-and-errors) | [Multi-turn](/guide/multi-turn); free-form keys are not a mandatory message format |
| Business Schema, fields, constraints | [IntentSchema / FieldResult / IntentConstraint](#native-results-and-errors) | [Schema support](/api/schema) |
| Model API configuration | [ApiExecutorConfig](#api-adapter) | [Model APIs](/integrations/api) |
| MCP configuration, tools, handoffs | [IntentMcpAdapterConfig / HostPrepareResult](#mcp-and-host-handoffs) | [MCP](/api/mcp), [Codex](/integrations/codex) |
| CLI maintenance output | [MaintenanceReport](#maintenance-report) | [Maintenance](/operations/codex) |

Import the types you need rather than copying declarations. Full definitions below stay aligned with public source.

<span id="native结果与错误" aria-hidden="true"></span>

## Native, results, and errors

```ts
// Public recognition and clarification contract.

export type JsonValue = null | string | number | boolean | JsonValue[] | JsonObject;
export type JsonObject = { [key: string]: JsonValue };

export type IntentOutputOptions = {
  suggestions?: boolean;
  evidence?: boolean;
  diagnostics?: boolean;
  extensions?: boolean;
};
export type IntentLimits = {
  maxInputBytes: number;
  maxContextBytes: number;
  maxBaselineBytes: number;
  maxSchemaBytes: number;
  maxRequestBytes: number;
  maxOutputBytes: number;
  maxDepth: number;
  maxConcurrentParses: number;
  maxValidationChecks: number;
};
export type IntentSchema = import('schema-dsl/pure').JSONSchema | import('schema-dsl/pure').ObjectDslBuilder;
export type IntentConfig = {
  language?: string;
  executor?: ModelExecutor;
  schema?: IntentSchema;
  extensionSchema?: IntentSchema;
  semantics?: BusinessSemantics;
  timeoutMs?: number;
  limits?: Partial<IntentLimits>;
  defaultOutput?: IntentOutputOptions;
};
type ParseMaterials = {
  fields?: readonly string[] | 'all';
  context?: object;
  baseline?: EffectiveIntentSnapshot;
  referenceTime?: string;
  output?: IntentOutputOptions;
};
export type TextParseRequest = ParseMaterials & {
  /** @pattern \S */
  input: string;
  clarification?: ClarificationMaterials;
};
export type LocalAnswerRequest = ParseMaterials & {
  input?: never;
  clarification: BindingScope & {
    bindings: Binding[];
    responses: [StructuredResponse, ...StructuredResponse[]];
  };
};
export type IntentParseRequest = TextParseRequest | LocalAnswerRequest;
export type IntentParseOptions = { signal?: AbortSignal };

export type BusinessSemantics = {
  domain?: string;
  description?: string;
  terms?: Array<{ name: string; meaning: string; aliases?: string[] }>;
  actions?: Array<{
    name: string;
    meaning: string;
    examples?: string[];
    counterExamples?: string[];
  }>;
};

export const INTENT_CONTRACT_VERSION = '3.0' as const;
export type IntentContractVersion = typeof INTENT_CONTRACT_VERSION;
export type SourceRef = {
  root: 'input' | 'context' | 'baseline' | 'schema' | 'extensionSchema' | 'semantics' | 'referenceTime';
  pointer: string;
  quote?: string;
};
export type ExpressionOperand =
  | { type: 'literal'; value: JsonValue }
  | { type: 'input'; intentId: string; path: string }
  | { type: 'source'; ref: SourceRef };
export type ConstraintScope =
  | { type: 'global' }
  | { type: 'intent' | 'phase'; intentId: string }
  | { type: 'target'; intentId: string; referenceId: string };
export type StructuredExpression =
  | { type: 'comparison'; left: ExpressionOperand; operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'; right: ExpressionOperand }
  | { type: 'all' | 'any'; items: StructuredExpression[] }
  | { type: 'not'; item: StructuredExpression };
export type IntentConstraint = {
  id: string;
  kind: 'requirement' | 'prohibition' | 'precondition' | 'preference';
  text: string;
  scope: ConstraintScope;
  expression?: StructuredExpression;
};
export type IntentReference = {
  id: string;
  kind: 'intent' | 'entity' | 'source';
  ref: string | null;
  resolved: boolean;
  description?: string;
  sourceRefs?: SourceRef[];
};
export type IntentRelation = {
  id: string;
  fromId: string;
  toId: string;
  kind: 'before' | 'depends_on' | 'parallel' | 'exclusive' | 'conditional';
  condition?: string;
};
export type StructuredIntent = {
  id: string;
  domain: string | null;
  action: string | null;
  target: string | null;
  goal: string;
  understanding: 'clear' | 'ambiguous' | 'incomplete' | 'conflicted';
  constraints: IntentConstraint[];
  inputs: JsonObject;
  optional?: boolean;
  expectedOutput?: string[];
  references: IntentReference[];
  children: StructuredIntent[];
  extensions: JsonObject;
};
export type ChangeTarget =
  | { kind: 'intent' | 'constraint' | 'relation'; id: string }
  | { kind: 'unresolved'; description: string };
export type IntentDelta =
  | { path: string; operation: 'set'; before?: JsonValue; after: JsonValue }
  | { path: string; operation: 'remove'; before?: JsonValue; after?: never };
export type IntentChangeBase = {
  operation: 'add' | 'modify' | 'withdraw' | 'confirm' | 'reject';
  target: ChangeTarget;
  description: string;
  sourceRefs: SourceRef[];
};
export type IntentChange = IntentChangeBase & (
  | { effect: 'applied'; deltas?: IntentDelta[]; conditionId?: never }
  | { effect: 'conditional'; conditionId: string; deltas?: never }
  | { effect: 'unresolved'; conditionId?: string; deltas?: never }
);
export type EffectiveIntentSnapshot = {
  schemaVersion: IntentContractVersion;
  coverage: 'complete' | 'partial' | 'unavailable';
  scope: 'current_request' | 'provided_materials';
  intents: StructuredIntent[];
  constraints: IntentConstraint[];
  unresolved: string[];
  relations: IntentRelation[];
};
export type TurnUnderstanding = {
  kind: 'request' | 'amendment' | 'confirmation' | 'rejection' | 'withdrawal' | 'answer' | 'statement' | 'mixed' | 'unclear';
  normalizedInput: string;
  clarificationResults: ClarificationResult[];
  intentIds: string[];
  changes: IntentChange[];
  facts: JsonObject;
};
export type FieldResult = {
  container: 'inputs' | 'facts' | 'extensions';
  intentId: string | null;
  field: string;
  path: string;
  trigger: 'selection' | 'invalidation';
  status: 'present' | 'explicit_null' | 'not_provided' | 'unknown' | 'not_applicable' | 'invalid' | 'invalidated' | 'removed';
  explanation?: string;
  rawText?: string;
  sourceRefs?: SourceRef[];
};
export type IntentCandidate = {
  id: string;
  description: string;
  intentId?: string;
  sourceRefs: SourceRef[];
};
export type IntentIssue = {
  container?: 'inputs' | 'facts' | 'extensions';
  id: string;
  code: string;
  category: 'ambiguity' | 'missing' | 'conflict' | 'data' | 'context';
  message: string;
  intentId?: string;
  field?: string;
  path?: string;
  sourceRefs?: SourceRef[];
  candidates?: IntentCandidate[];
  questions?: Array<{ question: string; optionIds?: string[] }>;
  clarification?: IssueClarification;
};
export type Basis = 'formal' | 'declared' | 'proposed';
export type Owner = {kind: 'intent' | 'constraint'; id: string} | {kind: 'root'};
export type FieldAddress = Pick<FieldResult, 'container' | 'intentId' | 'field'>;
export type FieldLocation = FieldAddress & {path: string};
type Facet = 'domain' | 'action' | 'target';
type LocalTarget =
  | {kind: 'field'; location: FieldLocation}
  | {kind: 'reference'; intentId: string; referenceId: string}
  | {kind: 'facet'; intentId: string; facet: Facet}
  | {kind: 'constraint'; constraintId: string}
  | {kind: 'proposedValue'; owner: Owner; label: string};
type SuppliedTarget = {kind: 'supplied'; label: string};
export type ClarificationTarget = LocalTarget | SuppliedTarget;
type BindingScope = {
  /** @minLength 1 */
  scopeRef: string;
};
type ResponseIdentity = {
  /** @minLength 1 */
  ref: string;
  /** @type integer @minimum 1 @maximum 9007199254740991 */
  revision: number;
};
export type BindingRef = BindingScope & ResponseIdentity;
export type IssueClarification = {
  basis: Basis;
  /** @type integer @minimum 0 @maximum 9007199254740991 */
  questionIndex: number;
} & (
  | {target: LocalTarget; binding?: BindingRef}
  | {target: SuppliedTarget; binding: BindingRef}
);
export type AnswerForm = {kind: 'open'} | {
  kind: 'choice';
  /** @minItems 1 */
  options: Array<{
    /** @minLength 1 */
    id: string;
    /** @pattern \S */
    description: string;
    value?: JsonValue;
  }>;
};
export type Binding = ResponseIdentity & {
  target: ClarificationTarget;
  issue: Pick<IntentIssue, 'code'> & {category: Exclude<IntentIssue['category'], 'context'>};
  origin: 'issued' | 'declared';
  state: 'pending' | 'answered' | 'closed';
  answerForm: AnswerForm;
  knownValueRef?: SourceRef;
};
export type StructuredResponse = ResponseIdentity & ({kind: 'value'; value: JsonValue} | {kind: 'choice'; optionId: string} | {kind: 'decline'});
export type Response = StructuredResponse | (ResponseIdentity & {kind: 'input'});
export type ClarificationMaterials = BindingScope & {bindings: Binding[]; responses: Response[]};
export type AnswerRef = {kind: 'answer'} & BindingRef;
export type FieldEffect = {fieldResultPointer: string; valuePointer: string};
export type ClarificationResult = {answerRef: AnswerRef; status: 'resolved' | 'unresolved' | 'declined'; selectedOptionId?: string; fieldEffect?: FieldEffect};

export type IntentInference = {
  target: string;
  candidate?: JsonValue;
  explanation: string;
  sourceRefs: SourceRef[];
};
export type IntentSuggestion = {
  kind: 'clarification' | 'semantic_improvement' | 'conflict_warning';
  text: string;
  relatesTo?: string[];
};
export type SourceEvidence = { target: string; sourceRefs: SourceRef[] };
export type IntentDiagnostics = { durationMs?: number; modelCallCount?: number };
type ResultMaterials = {
  schemaVersion: IntentContractVersion;
  status: 'complete' | 'partial';
  effective: EffectiveIntentSnapshot;
  fieldResults: FieldResult[];
  issues: IntentIssue[];
  inferences: IntentInference[];
  suggestions?: IntentSuggestion[];
  evidence?: SourceEvidence[];
  diagnostics?: IntentDiagnostics;
};
export type TextIntentResult = ResultMaterials & {input: string; turn: TurnUnderstanding};
export type LocalAnswerResult = ResultMaterials & {
  input?: never;
  turn: Omit<TurnUnderstanding, 'normalizedInput' | 'kind' | 'changes'> & {kind: 'answer'; normalizedInput?: never; changes: []};
};
export type IntentResult = TextIntentResult | LocalAnswerResult;

export type IntentErrorCode =
  | 'INPUT_INVALID' | 'CONFIG_INVALID' | 'FIELD_UNKNOWN'
  | 'SCHEMA_INVALID' | 'SCHEMA_NOT_CONFIGURED' | 'SCHEMA_UNSUPPORTED_FOR_EXTRACTION'
  | 'EXECUTOR_NOT_CONFIGURED' | 'MODEL_AUTH_FAILED' | 'MODEL_RATE_LIMITED'
  | 'MODEL_REQUEST_FAILED' | 'MODEL_REFUSED' | 'MODEL_OUTPUT_INCOMPLETE'
  | 'MODEL_OUTPUT_INVALID' | 'MODEL_TIMEOUT' | 'REQUEST_ABORTED'
  | 'INSTANCE_DISPOSED' | 'RESOURCE_LIMIT' | 'INTERNAL_PROCESSING_FAILED'
  | 'HOST_REQUEST_NOT_FOUND' | 'HOST_SUBMISSION_CONFLICT';
export type IntentErrorStage = 'config' | 'input' | 'model' | 'validation' | 'output' | 'transport';
export type CandidateViolationCode = 'STRUCTURE' | 'MISSING_REQUIRED' | 'TYPE_MISMATCH' | 'UNKNOWN_KEY' | 'DUPLICATE_ID' | 'REFERENCE_NOT_FOUND' | 'SOURCE_INVALID' | 'FIELD_OWNERSHIP' | 'SEMANTIC_INVARIANT';
export type CandidateViolation = { rule: CandidateViolationCode; path: string };
export type IntentErrorDetails = {
  path?: string;
  limit?: string;
  allowed?: number;
  observed?: number;
  unit?: 'bytes' | 'depth' | 'calls';
  violations?: CandidateViolation[];
};
export type IntentErrorOptions = {
  stage?: IntentErrorStage;
  details?: IntentErrorDetails;
  cause?: unknown;
};
export type SerializedIntentError = {
  name: 'IntentError';
  code: IntentErrorCode;
  message: string;
  stage: IntentErrorStage;
  details?: IntentErrorDetails;
};


export type ModelRequest = {
  instructions: string;
  input: JsonObject;
  outputSchema: object;
  signal: AbortSignal;
};
export type ModelReply =
  | { outcome: 'complete'; text: string }
  | { outcome: 'refusal' | 'incomplete'; reason?: string };
export interface ModelExecutor {
  readonly id: string;
  generate(request: ModelRequest): Promise<ModelReply>;
}
```

<span id="responses-适配器" aria-hidden="true"></span>

## API adapter

The same adapter can explicitly select Chat Completions. Omitting protocol retains Responses.

```ts
export type ApiExecutorConfig = {
  provider: 'openai' | 'xai'; model: string; apiKey: string; baseURL?: string;
  protocol?: 'responses' | 'chat-completions';
  maxOutputTokens?: number; maxResponseBytes?: number; format?: 'json_schema' | 'text';
};
export declare function createApiExecutor(config: ApiExecutorConfig): ModelExecutor;
```

<span id="mcp-与宿主交接" aria-hidden="true"></span>

## MCP and host handoffs

```ts
export type IntentMcpProtocolVersion = '2025-06-18' | '2025-11-25' | '2026-07-28';
export type IntentMcpMode = 'executor' | 'host';
export type IntentMcpAdapterConfig = {mode?: IntentMcpMode; instances: Readonly<Record<string, Intent>>; toolPrefix?: string};
export type IntentMcpConnectOptions = {protocolVersion: IntentMcpProtocolVersion};
export type IntentMcpToolDefinition = {name: string; description: string; inputSchema: JsonObject; outputSchema: JsonObject};
export type IntentMcpToolResult = {resultType?: 'complete'; content: Array<{type: 'text'; text: string}>; structuredContent?: JsonObject; isError: boolean};
export interface IntentMcpSession {callTool(name: string, args: unknown, options?: IntentParseOptions): Promise<IntentMcpToolResult | undefined>; close(): Promise<void>}
export interface IntentMcpAdapter {readonly tools: readonly IntentMcpToolDefinition[]; connect(options: IntentMcpConnectOptions): IntentMcpSession; close(): Promise<void>}
export type IntentMcpParseRequest = IntentParseRequest & {instance?: string};
export type HostPrepareRequest = IntentMcpParseRequest;
export type HostTask = {kind: 'model_task'; requestId: string; submissionToken: string; instructions: string; input: JsonObject; outputSchema: JsonObject};
export type HostLocalResult = {kind: 'local_result'; result: LocalAnswerResult};
export type HostPrepareResult = HostTask | HostLocalResult;
export type HostAcceptRequest = {requestId: string; submissionToken: string; candidateText: string};
export type HostCancelRequest = {requestId: string; reason?: 'cancelled' | 'refusal' | 'incomplete'};
export type HostCancelReply = {requestId: string; status: 'cancelled' | 'already_cancelled' | 'already_completed'};
export type IntentMcpServerConfig = {mode?: IntentMcpMode; instances: Record<string, IntentConfig>; toolPrefix?: string};

export declare function createIntentMcpAdapter(config: IntentMcpAdapterConfig): IntentMcpAdapter;
```

<span id="维护报告" aria-hidden="true"></span>

## Maintenance report

This CLI JSON reply shape is not exported by the root SDK. Declare an equivalent type in your application if needed.

```ts
export type MaintenanceReport = {command: 'setup' | 'doctor' | 'clean'; status: 'ok' | 'planned' | 'conflict' | 'failed'; changed: boolean; checks: Array<{name: string; status: 'pass' | 'fail' | 'skipped'; message: string}>; paths: string[]; warnings: string[]};
```
