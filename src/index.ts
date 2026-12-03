export { Intent } from './intent.js';
export { IntentError } from './contracts/errors.js';
export { INTENT_CONTRACT_VERSION } from './contracts/public.js';
import { BASELINE_SCHEMA as baselineSchema, CANDIDATE_SCHEMA as candidateSchema, INTENT_REQUEST_SCHEMA as requestSchema, INTENT_RESULT_SCHEMA as resultSchema } from './contracts/generated.js';
import type {JsonObject} from './contracts/public.js';
function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {Object.values(value).forEach(freeze); Object.freeze(value);}
  return value;
}
export const INTENT_RESULT_SCHEMA: Readonly<JsonObject> = freeze(resultSchema) as unknown as Readonly<JsonObject>;
export const INTENT_REQUEST_SCHEMA: Readonly<JsonObject> = freeze(requestSchema) as unknown as Readonly<JsonObject>;
export const BASELINE_SCHEMA: Readonly<JsonObject> = freeze(baselineSchema) as unknown as Readonly<JsonObject>;
export const CANDIDATE_SCHEMA: Readonly<JsonObject> = freeze(candidateSchema) as unknown as Readonly<JsonObject>;
export type * from './contracts/public.js';
