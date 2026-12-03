import { Worker } from 'node:worker_threads';
import { IntentError } from '../contracts/errors.js';
import type { IntentErrorCode, IntentErrorStage } from '../contracts/public.js';
import type { FieldLocation } from '../contracts/public.js';
import type { AnswerFieldEvidence } from '../model/candidate.js';
import type { LocalScope, LocalScopeResult } from './settlement.js';
export interface ValidationTask {
  draft: import('../model/candidate.js').CandidateDraft;
  materials: Record<string, unknown>;
  schema?: import('../contracts/public.js').JsonObject;
  extension?: import('../contracts/public.js').JsonObject;
  selection: string[]; extensions: boolean; maxBytes: number; maxSchemaBytes: number; maxDepth: number; maxChecks: number; used: number;
  answerValues?: AnswerFieldEvidence[];
}
export type CoordinateCheck = {location: FieldLocation; path: string};
export type KnownNullCheck = {location: FieldLocation; path: string; values: import('../contracts/public.js').JsonObject};
export type SettlementTask = Pick<ValidationTask, 'schema' | 'extension' | 'maxSchemaBytes' | 'maxDepth' | 'maxChecks' | 'used'> & {
  local: LocalScope[];
  coordinates: CoordinateCheck[];
  knownNulls: KnownNullCheck[];
};
export interface ValidationReply {
  values: import('../model/candidate.js').CheckedField[];
  issues: import('../model/candidate.js').CheckedIssue[];
  used: number;
  expressions: Array<{key: string; value: import('../contracts/public.js').StructuredExpression}>;
  inputPaths: string[];
  local?: LocalScopeResult[];
}
interface Entry {data: ValidationTask | SettlementTask; signal: AbortSignal; resolve: (r: ValidationReply) => void; reject: (e: IntentError) => void; abort: () => void; usage?: (used: number) => void}
// One owned worker per Intent. Queue length is already bounded by recognition leases.
export class ValidationRunner {
  private worker: Worker | undefined;
  private running: Entry | undefined;
  private readonly queue: Entry[] = [];
  private closing = false;
  private terminating = false;
  private termination: Promise<void> = Promise.resolve();
  run(data: ValidationTask | SettlementTask, signal: AbortSignal, usage?: (used: number) => void): Promise<ValidationReply> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {reject(signal.reason); return;}
      if (this.closing) {reject(new IntentError('INSTANCE_DISPOSED')); return;}
      const entry: Entry = {data, signal, resolve, reject, abort: () => {}, ...(usage ? {usage} : {})};
      entry.abort = () => {
        if (this.running === entry) this.stop(signal.reason as IntentError);
        else {const index = this.queue.indexOf(entry); if (index >= 0) this.queue.splice(index, 1); signal.removeEventListener('abort', entry.abort); reject(signal.reason);}
      };
      signal.addEventListener('abort', entry.abort, {once: true}); this.queue.push(entry); this.pump();
    });
  }
  private pump(): void {
    if (this.running || this.terminating || this.closing) return;
    const next = this.queue.shift(); if (!next) {this.worker?.unref(); return;}
    this.running = next;
    if (!this.worker) {
      try {
        // --input-type describes the caller's stdin/eval source. A worker is a
        // file module, so inheriting that flag prevents Node from loading it.
        // Preserve other caller flags (loaders, memory limits, diagnostics).
        const hasInputType = process.execArgv.some(arg => arg === '--input-type' || arg.startsWith('--input-type='));
        const execArgv = hasInputType ? process.execArgv.filter((arg, i, args) => arg !== '--input-type' && !arg.startsWith('--input-type=') && args[i - 1] !== '--input-type') : undefined;
        const worker = new Worker(new URL('./schema/worker.mjs', import.meta.url), {env: {}, stdout: true, stderr: true, ...(execArgv ? {execArgv} : {})});
        // Dependency diagnostics may include schema keys. Never forward them to app logs/stdout.
        worker.stdout?.resume(); worker.stderr?.resume(); this.worker = worker;
        worker.on('message', (message: {reply?: ValidationReply; used?: number; error?: {code: IntentErrorCode; stage: IntentErrorStage; details?: import('../contracts/public.js').IntentErrorDetails}}) => {
          if (worker !== this.worker || this.terminating || !this.running) return;
          const entry = this.running; this.running = undefined; entry.signal.removeEventListener('abort', entry.abort);
          if (message.used !== undefined) entry.usage?.(message.used);
          if (message.reply) entry.resolve(message.reply);
          else if (message.error) entry.reject(new IntentError(message.error.code, {stage: message.error.stage, ...(message.error.details ? {details: message.error.details} : {})}));
          else entry.reject(new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'validation'}));
          this.pump();
        });
        worker.on('error', () => {if (worker === this.worker && !this.terminating) this.stop(new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'validation'}));});
        worker.on('exit', () => {if (worker === this.worker && !this.terminating) this.stop(new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'validation'}));});
      } catch {this.stop(new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'validation'})); return;}
    }
    this.worker.ref();
    try {this.worker.postMessage(next.data);} catch {this.stop(new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'validation'}));}
  }
  private stop(error: IntentError): Promise<void> {
    if (this.terminating) return this.termination;
    const entry = this.running, worker = this.worker; this.running = undefined; this.worker = undefined; this.terminating = true;
    entry?.signal.removeEventListener('abort', entry.abort);
    // Reject physical work only AFTER the old worker has exited; then pump the next generation.
    this.termination = Promise.resolve(worker?.terminate()).catch(() => {}).then(() => {entry?.reject(error); this.terminating = false; this.pump();});
    return this.termination;
  }
  close(): Promise<void> {
    if (this.closing) return this.termination; this.closing = true;
    for (const entry of this.queue.splice(0)) {entry.signal.removeEventListener('abort', entry.abort); entry.reject(new IntentError('INSTANCE_DISPOSED'));}
    return this.stop(new IntentError('INSTANCE_DISPOSED'));
  }
}
