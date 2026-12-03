import type {FieldResult, IntentIssue, IntentResult, JsonValue} from './public.js';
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

// Only the private recognition entry point receives these records. The producer
// must have verified the caller's independent declaration and exact value
// association before passing them here. Public binding preflight belongs to B2.
export type VerifiedBinding = Readonly<{
  binding: BindingRef;
  target: ClarificationTarget;
  issue: Pick<IntentIssue, 'code'> & {category: Exclude<IntentIssue['category'], 'context'>};
  origin: 'issued' | 'declared';
  state: 'pending' | 'answered' | 'closed';
  knownValue?: {target: ClarificationTarget; value: JsonValue};
}>;
