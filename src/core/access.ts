import type { IntentParseRequest, IntentParseOptions, IntentResult, ModelRequest } from '../contracts/public.js';
import type { IntentError } from '../contracts/errors.js';
import type { BoundIntentResult, BoundParseRequest, BoundParseResult, VerifiedBinding } from '../contracts/clarification.js';

// Shared by the Native and MCP entries through one build chunk. No global
// registry, runtime discovery or public lifecycle API is added to Intent.
export interface RecognitionLease<Result extends IntentResult = IntentResult> {
  readonly request: ModelRequest;
  readonly terminated: Promise<IntentError>;
  accept(text: string): Promise<Result>;
  hold<T>(work: () => Promise<T>): Promise<T>;
  close(): void;
  abort(error: IntentError): void;
  assertActive(): void;
  measureTask(value: unknown): void;
}
export interface IntentAccess {
  assertAvailable(executor: boolean): void;
  prepare(request: IntentParseRequest, options?: IntentParseOptions): RecognitionLease;
  parseClarification(request: IntentParseRequest, bindings: readonly VerifiedBinding[], options?: IntentParseOptions): Promise<BoundIntentResult>;
  parseBound(request: BoundParseRequest, options?: IntentParseOptions): Promise<BoundParseResult>;
}
export const intentAccess = new WeakMap<object, IntentAccess>();
