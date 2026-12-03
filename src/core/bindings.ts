import type {AnswerRef, Binding, BindingRef, ClarificationMaterials, ClarificationTarget, FieldAddress, Response} from '../contracts/public.js';
import type {EffectiveIntentSnapshot, JsonObject, JsonValue, SourceRef} from '../contracts/public.js';
import {fail, isAnswerableIssueCode} from '../contracts/errors.js';
import {plain} from '../internal/json.js';
import {escapeToken, resolve, tokens} from '../internal/pointer.js';
import type {CoordinateCheck, KnownNullCheck} from '../schema/runner.js';
import {indexSnapshot} from './invariants.js';

export type SnapshotIndex = ReturnType<typeof indexSnapshot>;
// Produced by preflight after verifying the exact target of any known value.
export type VerifiedBinding = Readonly<Pick<Binding, 'target' | 'issue' | 'origin' | 'state' | 'answerForm'> & {
  binding: BindingRef;
  knownValue?: JsonValue;
}>;

export type AcceptedAnswer = {answerRef: AnswerRef; binding: VerifiedBinding; response: Response; value?: JsonValue; priorValue?: JsonValue; selectedOptionId?: string};
export type PreparedAnswers = {bindings: VerifiedBinding[]; answers: AcceptedAnswer[]; coordinates: CoordinateCheck[]; knownNulls: KnownNullCheck[]; baseline?: SnapshotIndex};

export const fieldPath = (field: string) => '/' + escapeToken(field);
export const fieldIdentity = ({container, intentId, field}: FieldAddress) => JSON.stringify([container, intentId, field]);
export const inputError = (path: string): never => fail('INPUT_INVALID', 'input', path);
const hasId = (value: unknown): value is string => typeof value === 'string' && value.length > 0;
const version = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;
const pointer = (value: unknown, path: string): string[] => {
  if (typeof value !== 'string') return inputError(path);
  try {return tokens(value);} catch {return inputError(path);}
};
function object(value: unknown, path: string, required: string[], optional: string[] = []): Record<string, unknown> {
  if (!plain(value)) return inputError(path);
  for (const key of required) if (!Object.hasOwn(value, key)) inputError(path + '/' + key);
  for (const key of Object.keys(value)) if (!required.includes(key) && !optional.includes(key)) inputError(path + '/' + escapeToken(key));
  return value;
}
function targetShape(value: unknown, path: string): ClarificationTarget {
  const target = object(value, path, ['kind'], ['location', 'intentId', 'referenceId', 'facet', 'constraintId', 'owner', 'label']);
  const id = (key: string) => {if (!hasId(target[key])) inputError(path + '/' + key);};
  switch (target.kind) {
    case 'field': {
      object(target, path, ['kind', 'location']);
      const where = path + '/location', location = object(target.location, where, ['container', 'intentId', 'field', 'path']);
      if (!['facts', 'inputs', 'extensions'].includes(location.container as string)) inputError(where + '/container');
      if (location.container === 'facts' ? location.intentId !== null : !hasId(location.intentId)) inputError(where + '/intentId');
      if (typeof location.field !== 'string') inputError(where + '/field');
      if (pointer(location.path, where + '/path')[0] !== location.field) inputError(where + '/path');
      break;
    }
    case 'facet':
      object(target, path, ['kind', 'intentId', 'facet']); id('intentId');
      if (!['domain', 'action', 'target'].includes(target.facet as string)) inputError(path + '/facet');
      break;
    case 'reference': object(target, path, ['kind', 'intentId', 'referenceId']); id('intentId'); id('referenceId'); break;
    case 'constraint': object(target, path, ['kind', 'constraintId']); id('constraintId'); break;
    case 'proposedValue': {
      object(target, path, ['kind', 'owner', 'label']);
      const owner = object(target.owner, path + '/owner', ['kind'], ['id']);
      if (owner.kind === 'root') object(owner, path + '/owner', ['kind']);
      else if (owner.kind !== 'intent' && owner.kind !== 'constraint' || !hasId(owner.id)) inputError(path + '/owner');
      id('label'); break;
    }
    case 'supplied': object(target, path, ['kind', 'label']); id('label'); break;
    default: return inputError(path + '/kind');
  }
  return target as unknown as ClarificationTarget;
}

export function targetPointer(index: SnapshotIndex | undefined, target: ClarificationTarget): string | undefined {
  if (target.kind === 'field' && target.location.intentId !== null) {
    const owner = index?.nodePaths.get(target.location.intentId);
    return owner && owner + '/' + target.location.container + target.location.path;
  }
  if (target.kind === 'facet') {
    const owner = index?.nodePaths.get(target.intentId);
    return owner && owner + '/' + target.facet;
  }
  if (target.kind === 'reference') {
    const owner = index?.nodes.get(target.intentId);
    const slot = owner?.references.findIndex(ref => ref.id === target.referenceId);
    if (slot !== undefined && slot >= 0) return index!.nodePaths.get(target.intentId) + '/references/' + slot + '/ref';
  }
  return undefined;
}

function checkTarget(index: SnapshotIndex | undefined, target: ClarificationTarget, path: string, complete: boolean): void {
  // An absent owner in a partial view carries no deletion or ownership proof.
  if (target.kind === 'reference' && index?.nodes.has(target.intentId) && !targetPointer(index, target)) inputError(path + '/referenceId');
  if (!index || !complete) return;
  if ((target.kind === 'facet' || target.kind === 'reference') && !index.nodes.has(target.intentId)) inputError(path + '/intentId');
  if (target.kind === 'constraint' && !index.constraints.has(target.constraintId)) inputError(path + '/constraintId');
  if (target.kind === 'proposedValue' && target.owner.kind !== 'root' &&
      !(target.owner.kind === 'intent' ? index.nodes : index.constraints).has(target.owner.id)) inputError(path + '/owner/id');
}

const missing = (issue: Binding['issue']) => issue.category === 'missing' || ['FIELD_REQUIRED_MISSING', 'INTENT_INFORMATION_MISSING'].includes(issue.code);
export function answerTargetKey(target: ClarificationTarget): string | undefined {
  switch (target.kind) {
    case 'field': return JSON.stringify([target.kind, fieldIdentity(target.location), target.location.path]);
    case 'constraint': return JSON.stringify([target.kind, target.constraintId]);
    case 'reference': return JSON.stringify([target.kind, target.intentId, target.referenceId]);
    case 'facet': return JSON.stringify([target.kind, target.intentId, target.facet]);
    default: return undefined;
  }
}

function knownRef(value: unknown, verified: VerifiedBinding, index: SnapshotIndex | undefined, materials: Record<string, unknown>, path: string): JsonValue {
  const ref = object(value, path, ['root', 'pointer'], ['quote']) as SourceRef;
  const parts = pointer(ref.pointer, path + '/pointer');
  if (ref.root !== 'baseline' && ref.root !== 'context') inputError(path + '/root');
  if (!parts.length) inputError(path + '/pointer');
  const target = verified.target;
  if ((ref.root === 'context' || target.kind !== 'field') && verified.origin !== 'declared') inputError(path + '/root');
  const actualPointer = targetPointer(index, target);
  if (target.kind === 'field' || target.kind === 'facet' || target.kind === 'reference') {
    if (ref.root === 'baseline') {
      if (actualPointer !== '/baseline' + ref.pointer) inputError(path + '/pointer');
    } else if (target.kind === 'field') {
      const location = target.location;
      const suffix = [location.container, ...tokens(location.path)];
      const parent = parts.slice(0, -suffix.length);
      const owner = resolve(materials.context, parent.length ? '/' + parent.map(escapeToken).join('/') : '').value;
      const sameOwner = plain(owner) && (location.intentId === null ? parent.length === 0 && !Object.hasOwn(owner, 'id') : owner.id === location.intentId);
      if (!sameOwner ||
          parts.length < suffix.length || suffix.some((key, i) => parts[parent.length + i] !== key)) inputError(path + '/pointer');
      if (actualPointer && resolve(materials.baseline, actualPointer.slice('/baseline'.length)).found) inputError(path + '/pointer');
    } else if (target.kind === 'facet') {
      const parent = '/' + parts.slice(0, -1).map(escapeToken).join('/');
      const owner = resolve(materials.context, parts.length === 1 ? '' : parent).value;
      if (!plain(owner) || owner.id !== target.intentId || parts.at(-1) !== target.facet || actualPointer) inputError(path + '/pointer');
    } else {
      const parent = parts.slice(0, -3), owner = resolve(materials.context, parent.length ? '/' + parent.map(escapeToken).join('/') : '').value;
      const refIndex = parts.at(-2) ?? '';
      const reference = plain(owner) && Array.isArray(owner.references) && /^(0|[1-9][0-9]*)$/.test(refIndex) ? owner.references[Number(refIndex)] : undefined;
      if (parts.length < 3 || parts.at(-3) !== 'references' || parts.at(-1) !== 'ref' || !plain(owner) || owner.id !== target.intentId ||
        !plain(reference) || reference.id !== target.referenceId || reference.resolved !== true || actualPointer) inputError(path + '/pointer');
    }
  } else {
    const owner = target.kind === 'proposedValue' ? target.owner : undefined;
    const constraint = target.kind === 'constraint' ? index?.constraints.get(target.constraintId)
      : owner?.kind === 'constraint' ? index?.constraints.get(owner.id) : undefined;
    const ownerId = owner?.kind === 'intent' ? owner.id : constraint && constraint.scope.type !== 'global' ? constraint.scope.intentId : undefined;
    if (ref.root === 'baseline') {
      // A baseline's actual values live in an identified node's business bag.
      const matching = [...index?.nodePaths.entries() ?? []].find(([, owner]) =>
        ['inputs', 'extensions'].some(bag => ('/baseline' + ref.pointer).startsWith(owner + '/' + bag + '/')));
      if (!matching || ownerId !== undefined && matching[0] !== ownerId) inputError(path + '/pointer');
    } else {
      let parent = materials.context;
      for (const [i, key] of parts.entries()) {
        if (plain(parent) && typeof parent.id === 'string' && (plain(parent.inputs) || plain(parent.extensions))) {
          if (key !== 'children' || !Array.isArray(parent.children) || i + 2 >= parts.length) {
            if (!['inputs', 'extensions'].includes(key) || i === parts.length - 1 || ownerId !== undefined && parent.id !== ownerId) inputError(path + '/pointer');
            break;
          }
        }
        parent = resolve(parent, '/' + escapeToken(key)).value;
      }
    }
  }
  const resolved = resolve(materials[ref.root], ref.pointer);
  if (!resolved.found) inputError(path + '/pointer');
  if (ref.quote !== undefined && (typeof ref.quote !== 'string' || typeof resolved.value !== 'string' || !resolved.value.includes(ref.quote))) inputError(path + '/quote');
  return resolved.value as JsonValue;
}

export function prepareAnswers(materials: Record<string, unknown>, hasInput: boolean): PreparedAnswers {
  const baseline = materials.baseline as EffectiveIntentSnapshot | undefined;
  const index = baseline && indexSnapshot(baseline, '/baseline', inputError, true);
  const root = '/clarification';
  const raw = materials.clarification === undefined && hasInput ? {scopeRef: '', bindings: [], responses: []}
    : object(materials.clarification, root, ['scopeRef', 'bindings', 'responses']);
  if (materials.clarification !== undefined && !hasId(raw.scopeRef)) inputError(root + '/scopeRef');
  for (const key of ['bindings', 'responses'] as const) if (!Array.isArray(raw[key])) inputError(root + '/' + key);
  const request = raw as ClarificationMaterials;
  if (!hasInput && !request.responses.length) inputError(root + '/responses');
  const bindings = new Map<string, VerifiedBinding>(), targets = new Set<string>();
  const coordinates: CoordinateCheck[] = [];
  const knownNulls: KnownNullCheck[] = [];
  const priorValues = new Map<string, JsonValue>();
  for (const [i, rawBinding] of request.bindings.entries()) {
    const path = root + '/bindings/' + i;
    const r = object(rawBinding, path, ['ref', 'revision', 'target', 'issue', 'origin', 'state', 'answerForm'], ['knownValueRef']);
    if (!hasId(r.ref) || bindings.has(r.ref)) inputError(path + '/ref');
    if (!version(r.revision)) inputError(path + '/revision');
    if (r.origin !== 'issued' && r.origin !== 'declared') inputError(path + '/origin');
    if (!['pending', 'answered', 'closed'].includes(r.state as string)) inputError(path + '/state');
    const target = targetShape(r.target, path + '/target');
    checkTarget(index, target, path + '/target', baseline?.coverage === 'complete');
    if (target.kind === 'field' && target.location.path !== fieldPath(target.location.field)) coordinates.push({location: target.location, path: path + '/target/location/path'});
    const issue = object(r.issue, path + '/issue', ['category', 'code']);
    if (typeof issue.code !== 'string' || !isAnswerableIssueCode(issue.code)) inputError(path + '/issue/code');
    if (!['ambiguity', 'missing', 'conflict', 'data'].includes(issue.category as string) ||
        (target.kind === 'field') !== (issue.category === 'data') || target.kind === 'constraint' && !['ambiguity', 'conflict'].includes(issue.category as string)) inputError(path + '/issue/category');
    const form = object(r.answerForm, path + '/answerForm', ['kind'], ['options']);
    if (form.kind === 'open') object(form, path + '/answerForm', ['kind']);
    else if (form.kind === 'choice') {
      if (!Array.isArray(form.options) || !form.options.length) inputError(path + '/answerForm/options');
      const ids = new Set<string>();
      for (const [j, record] of (form.options as unknown[]).entries()) {
        const at = path + '/answerForm/options/' + j, option = object(record, at, ['id', 'description'], ['value']);
        if (!hasId(option.id) || ids.has(option.id)) return inputError(at + '/id');
        if (typeof option.description !== 'string' || !option.description.trim()) inputError(at + '/description');
        ids.add(option.id);
      }
    } else inputError(path + '/answerForm/kind');
    const binding: VerifiedBinding = {binding: {scopeRef: request.scopeRef, ref: rawBinding.ref, revision: rawBinding.revision},
      target, issue: rawBinding.issue, origin: rawBinding.origin, state: rawBinding.state, answerForm: rawBinding.answerForm};
    const actual = targetPointer(index, target);
    const known = actual ? resolve(baseline, actual.slice('/baseline'.length)) : undefined;
    const knownValue = r.knownValueRef === undefined ? undefined : knownRef(r.knownValueRef, binding, index, materials, path + '/knownValueRef');
    const resolved = target.kind === 'reference' && index?.nodes.get(target.intentId)?.references.some(ref => ref.id === target.referenceId && ref.resolved);
    const value = knownValue !== undefined ? knownValue : known?.found && !(target.kind === 'facet' && known.value === null) && (target.kind !== 'reference' || resolved) ? known.value as JsonValue : undefined;
    let verifiedValue = value;
    if (target.kind === 'field') {
      if (known?.found) priorValues.set(rawBinding.ref, known.value as JsonValue);
      else if (knownValue !== undefined) priorValues.set(rawBinding.ref, knownValue);
    }
    if (binding.state === 'pending' && missing(binding.issue) && (value !== undefined || resolved)) {
      const at = path + (knownValue !== undefined ? '/knownValueRef' : '/issue');
      const location = target.kind === 'field' ? target.location : undefined;
      const owner = location?.intentId != null ? index?.nodes.get(location.intentId) : undefined;
      if (value === null && known?.found && owner && location && location.container !== 'facts') {
        knownNulls.push({location, path: at, values: owner[location.container] as JsonObject});
        verifiedValue = undefined;
      } else inputError(at);
    }
    const key = answerTargetKey(target);
    if (binding.state === 'pending' && key !== undefined) {
      if (targets.has(key)) inputError(path + '/target');
      targets.add(key);
    }
    bindings.set(rawBinding.ref, {...binding, ...(verifiedValue !== undefined ? {knownValue: verifiedValue} : {})});
  }
  const seen = new Set<string>(), writers = new Set<string>();
  const answers = request.responses.map((response, i): AcceptedAnswer => {
    const path = root + '/responses/' + i;
    const r = object(response, path, ['ref', 'revision', 'kind'], ['value', 'optionId']);
    if (!hasId(r.ref) || seen.has(r.ref)) return inputError(path + '/ref');
    const binding = bindings.get(r.ref);
    if (binding?.state !== 'pending') return inputError(path + '/ref');
    if (r.revision !== binding.binding.revision) inputError(path + '/revision');
    seen.add(r.ref);
    let value: JsonValue | undefined, selectedOptionId: string | undefined;
    switch (response.kind) {
      case 'input':
        if (!hasInput) inputError(path + '/kind');
        object(r, path, ['ref', 'revision', 'kind']); break;
      case 'decline': object(r, path, ['ref', 'revision', 'kind']); break;
      case 'choice': {
        object(r, path, ['ref', 'revision', 'kind', 'optionId']);
        if (binding.answerForm.kind !== 'choice') return inputError(path + '/kind');
        const option = binding.answerForm.options.find(opt => opt.id === response.optionId);
        if (!option) return inputError(path + '/optionId');
        selectedOptionId = option.id; value = option.value; break;
      }
      case 'value':
        object(r, path, ['ref', 'revision', 'kind', 'value']);
        if (binding.answerForm.kind !== 'open') inputError(path + '/kind');
        value = response.value; break;
      default: return inputError(path + '/kind');
    }
    if (binding.target.kind === 'field' && (response.kind === 'value' || response.kind === 'choice')) {
      const location = binding.target.location, key = fieldIdentity(location);
      if (location.path !== fieldPath(location.field) || writers.has(key)) inputError(path + '/ref');
      writers.add(key);
    }
    const priorValue = priorValues.get(binding.binding.ref);
    return {answerRef: {kind: 'answer', ...binding.binding}, binding, response, ...(priorValue === undefined ? {} : {priorValue}),
      ...(selectedOptionId === undefined ? {} : {selectedOptionId}), ...(value === undefined ? {} : {value})};
  });
  return {bindings: [...bindings.values()], answers, coordinates, knownNulls, ...(index ? {baseline: index} : {})};
}
