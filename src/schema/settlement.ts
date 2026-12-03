import type {FieldAddress} from '../contracts/clarification.js';
import type {JsonObject, JsonValue} from '../contracts/public.js';
import {cloneJson, equalJson} from '../internal/json.js';
import type {Definition, FieldPlan} from './compile.js';
import {proveField, type BusinessValidator, type ValidationBudget} from './validate.js';

export type LocalFieldAnswer = {field: string; eligible: boolean; value?: JsonValue};
export type LocalScope = Pick<FieldAddress, 'container' | 'intentId'> & {before: JsonObject; answers: LocalFieldAnswer[]};
export type LocalFieldCheck = {field: string; status: 'present' | 'explicit_null' | 'invalidated' | 'invalid' | 'unknown'; held?: true};
export type LocalScopeResult = Pick<LocalScope, 'container' | 'intentId'> & {values: JsonObject; fields: LocalFieldCheck[]};
type Trial = {updates: JsonObject; removed: string[]; fields: LocalFieldCheck[]};

function put(bag: JsonObject, name: string, value: JsonValue): void {
  Object.defineProperty(bag, name, {value, configurable: true, enumerable: true, writable: true});
}

function apply(bag: JsonObject, trial: Trial): void {
  for (const name of trial.removed) delete bag[name];
  for (const [name, value] of Object.entries(trial.updates)) put(bag, name, value);
}

/** Each scope matches one independent field-validation bag used by checkFields. */
export function settleScope(scope: LocalScope, spec: Definition | undefined, validator: BusinessValidator, budget: ValidationBudget): LocalScopeResult {
  const {before, container, intentId} = scope;
  const declared = new Set(spec?.fields);
  const answers = [...scope.answers].sort((a, b) => a.field < b.field ? -1 : a.field > b.field ? 1 : 0);
  const direct = new Set(answers.map(answer => answer.field));
  const oldFields = Object.keys(before).sort();
  const directory = [...new Set([...declared, ...oldFields, ...direct])].sort();
  const plans = new Map<string, FieldPlan>();
  const reverse = new Map(directory.map(name => [name, new Set<string>()]));
  const neighbors = new Map(directory.map(name => [name, new Set<string>()]));
  const connect = (left: string, right: string) => {neighbors.get(left)?.add(right); neighbors.get(right)?.add(left);};
  // Conditional and dynamic rules can govern an inherited field outside the
  // root declaration. Plan over the directory, then validate only reached fields.
  if (spec) for (const name of directory) {
    budget.take();
    const plan = spec.plan(name, directory);
    plans.set(name, plan);
    for (const read of plan.reads) {
      reverse.get(read)?.add(name);
      connect(name, read);
    }
  }
  const candidates = cloneJson(before);
  const writable = ({field, eligible}: LocalFieldAnswer) => eligible && declared.has(field);
  for (const answer of answers) if (writable(answer) && answer.value !== undefined) put(candidates, answer.field, answer.value);
  // An unbounded semantic read on a direct answer cannot prove independence.
  for (const name of direct) if (spec?.needsSemantics(name, candidates, new Set())) for (const other of directory) connect(name, other);

  const groups: LocalFieldAnswer[][] = [];
  const seen = new Set<string>(), byField = new Map(answers.map(answer => [answer.field, answer]));
  for (const answer of answers) {
    if (seen.has(answer.field)) continue;
    const group: LocalFieldAnswer[] = [];
    const pending = [answer.field]; seen.add(answer.field);
    for (const name of pending) {
      const member = byField.get(name); if (member) group.push(member);
      for (const other of neighbors.get(name)!) if (!seen.has(other)) {seen.add(other); pending.push(other);}
    }
    groups.push(group);
  }

  const check = (name: string, view: JsonObject): 'valid' | 'invalid' | 'unknown' => {
    const plan = plans.get(name);
    if (!plan || !Object.hasOwn(view, name)) return 'unknown';
    // Coverage describes interpretation, so only an actual removal establishes
    // absence here. An unprovided sibling remains unknown.
    const absent = new Set(oldFields.filter(field => !Object.hasOwn(view, field)));
    const proof = proveField(spec!, plan, view, new Map([...absent].map(field => [field, 'absent'] as const)), validator, budget);
    if (proof.status !== 'valid') return proof.status;
    return spec!.needsSemantics(name, view, absent) ? 'unknown' : 'valid';
  };
  const affected = (changed: Set<string>, writes: Set<string>): string[] => {
    const pending = [...changed], checked = new Set(pending);
    for (const name of pending) for (const reader of reverse.get(name) ?? []) {
      if (!checked.has(reader)) {checked.add(reader); pending.push(reader);}
    }
    return oldFields.filter(name => checked.has(name) && !writes.has(name));
  };
  const originalProof = new Map<string, ReturnType<typeof check>>();
  const oldValid = (name: string): boolean => {
    if (!originalProof.has(name)) originalProof.set(name, check(name, before));
    return originalProof.get(name) === 'valid';
  };
  const attempt = (group: LocalFieldAnswer[], seed: JsonObject): Trial => {
    const view = cloneJson(seed), updates: JsonObject = {}, removed = new Set<string>(), changed = new Set<string>();
    const writes = new Set(group.map(answer => answer.field));
    for (const answer of group) {
      const {field, value} = answer;
      if (!writable(answer) || value === undefined) continue;
      put(view, field, value);
      if (!Object.hasOwn(before, field) || !equalJson(before[field], value)) {
        changed.add(field); put(updates, field, value);
      }
    }
    const failures = new Map<string, 'invalid' | 'unknown'>();
    const checkDirect = () => {
      for (const answer of group) {
        const {field, value} = answer;
        const proof = writable(answer) && value !== undefined ? check(field, view) : 'unknown';
        if (proof !== 'valid') failures.set(field, proof);
      }
      return failures.size === 0;
    };
    const abort = (): Trial => ({updates: {}, removed: [], fields: group.map(({field}) => ({field,
      status: failures.get(field) ?? 'unknown', ...(failures.has(field) ? {} : {held: true})}))});
    if (!checkDirect()) return abort();

    // Propagate only definite removals, synchronously, within the affected old
    // values. Every round either finishes or removes at least one old binding.
    while (changed.size) {
      const next: string[] = [];
      for (const field of affected(changed, writes)) {
        if (removed.has(field)) continue;
        if (!oldValid(field)) return abort();
        const proof = check(field, view);
        if (proof === 'unknown') return abort();
        if (proof === 'invalid') next.push(field);
      }
      if (!next.length) break;
      for (const field of next) {delete view[field]; removed.add(field); changed.add(field);}
    }
    if (removed.size && !checkDirect()) return abort();
    for (const field of removed) {
      // Later removals may have made this old value valid again.
      put(view, field, before[field]!);
      const proof = check(field, view);
      delete view[field];
      if (proof !== 'invalid') return abort();
    }
    return {updates, removed: [...removed].sort(), fields: [
      ...group.map(({field, value}): LocalFieldCheck => ({field, status: value === null ? 'explicit_null' : 'present'})),
      ...[...removed].sort().map((field): LocalFieldCheck => ({field, status: 'invalidated'})),
    ]};
  };

  let trials = groups.map(group => attempt(group, before));
  if (trials.length > 1) {
    for (const [i, trial] of trials.entries()) {
      if (!trial.fields.some(field => field.status === 'present' || field.status === 'explicit_null')) continue;
      const seed = cloneJson(before);
      const others = trials.filter((_, j) => j !== i);
      others.forEach(other => apply(seed, other));
      if (equalJson(seed, before)) continue;
      if (!equalJson(attempt(groups[i]!, seed), trial)) {
        // If independence cannot be reproduced on the combined state, retry
        // as one conservative group, always starting at the original state.
        trials = [attempt(groups.flat(), before)];
        break;
      }
    }
  }
  const values = cloneJson(before);
  trials.forEach(trial => apply(values, trial));
  return {container, intentId, values, fields: trials.flatMap(trial => trial.fields)};
}
