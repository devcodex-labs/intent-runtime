import type {FieldResult, IntentIssue, IntentParseRequest, IntentResult, JsonValue, SourceRef} from './public.js';
import type {CandidateDraft} from '../model/candidate.js';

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
export type BindingRef = {scopeRef: string; ref: string; revision: number};
export type IssueClarification = {basis: Basis; questionIndex: number} & (
  | {target: LocalTarget; binding?: BindingRef}
  | {target: SuppliedTarget; binding: BindingRef}
);
export type BoundIntentIssue = IntentIssue & {clarification?: IssueClarification};
export type BoundIntentResult = Omit<IntentResult, 'issues'> & {issues: BoundIntentIssue[]};

export type AnswerForm = {kind: 'open'} | {kind: 'choice'; options: Array<{id: string; description: string; value?: JsonValue}>};
export type Binding = {
  ref: string;
  revision: number;
  target: ClarificationTarget;
  issue: VerifiedBinding['issue'];
  origin: VerifiedBinding['origin'];
  state: VerifiedBinding['state'];
  answerForm: AnswerForm;
  knownValueRef?: SourceRef;
};
type StructuredResponse = {kind: 'value'; value: JsonValue} | {kind: 'choice'; optionId: string} | {kind: 'decline'};
export type Response = Pick<Binding, 'ref' | 'revision'> & (StructuredResponse | {kind: 'input'});
export type ClarificationMaterials = {scopeRef: string; bindings: Binding[]; responses: Response[]};
export type BoundParseRequest = Omit<IntentParseRequest, 'input'> & (
  | {input: string; clarification?: ClarificationMaterials}
  | {input?: never; clarification: Omit<ClarificationMaterials, 'responses'> & {responses: [Response & StructuredResponse, ...Array<Response & StructuredResponse>]}}
);
export type AnswerRef = {kind: 'answer'} & BindingRef;
export type FieldEffect = {fieldResultPointer: string; valuePointer: string};
export type ClarificationResult = {answerRef: AnswerRef; status: 'resolved' | 'unresolved' | 'declined'; selectedOptionId?: string; fieldEffect?: FieldEffect};
type Receipts = {clarificationResults: ClarificationResult[]};
export type BoundTextResult = BoundIntentResult & {turn: IntentResult['turn'] & Receipts};
export type LocalAnswerResult = Omit<BoundIntentResult, 'input' | 'turn'> & {
  input?: never;
  turn: Omit<IntentResult['turn'], 'normalizedInput' | 'kind' | 'changes'> & Receipts & {kind: 'answer'; normalizedInput?: never; changes: []};
};
export type BoundParseResult = BoundTextResult | LocalAnswerResult;

type DraftOwner = {kind: 'root' | 'intent'} | {kind: 'constraint'; constraintKey: string};
type DraftLocalTarget =
  | {kind: 'field'}
  | {kind: 'reference'; referenceKey: string}
  | {kind: 'facet'; facet: Facet}
  | {kind: 'constraint'; constraintKey: string}
  | {kind: 'proposedValue'; owner: DraftOwner; label: string};
type DraftClarification = {questionKey: string} & (
  | {target: DraftLocalTarget; binding?: BindingRef}
  | {target: {kind: 'supplied'}; binding: BindingRef}
);
export type ClarificationIssueDraft = Omit<CandidateDraft['issues'][number], 'questions'> & {
  questions: Array<CandidateDraft['issues'][number]['questions'][number] & {key: string}>;
  clarification?: DraftClarification;
};
export type ClarificationDraft = Omit<CandidateDraft, 'issues'> & {issues: ClarificationIssueDraft[]};

export type AnswerDraft = {
  answerRef: AnswerRef;
  field?: {ownerKey: string | null; container: FieldAddress['container']; field: string};
  interpretation?: {explanation: string; sources: SourceRef[]; optionId?: string};
};
export type BoundDraft = ClarificationDraft & {answers?: AnswerDraft[]};
export type AnswerFieldEvidence = NonNullable<AnswerDraft['field']> & {answerRef: AnswerRef; value: JsonValue};

// Only the private recognition entry point receives these records. The producer
// must have verified the caller's independent declaration and exact value
// association before passing them here.
export type VerifiedBinding = Readonly<{
  binding: BindingRef;
  target: ClarificationTarget;
  issue: Pick<IntentIssue, 'code'> & {category: Exclude<IntentIssue['category'], 'context'>};
  origin: 'issued' | 'declared';
  state: 'pending' | 'answered' | 'closed';
  answerForm?: AnswerForm;
  knownValue?: {target: ClarificationTarget; value: JsonValue};
}>;
