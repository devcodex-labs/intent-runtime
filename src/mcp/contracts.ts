import type {IntentParseRequest, JsonObject, LocalAnswerResult} from '../contracts/public.js';

export type IntentMcpParseRequest = IntentParseRequest & {instance?: string};
export type HostPrepareRequest = IntentMcpParseRequest;
export type HostTask = {kind: 'model_task'; requestId: string; submissionToken: string; instructions: string; input: JsonObject; outputSchema: JsonObject};
export type HostLocalResult = {kind: 'local_result'; result: LocalAnswerResult};
export type HostPrepareResult = HostTask | HostLocalResult;
