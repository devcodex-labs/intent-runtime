import type { CandidateViolationCode, EffectiveIntentSnapshot, IntentResult, StructuredIntent, IntentConstraint, StructuredExpression } from '../contracts/public.js';
import type { CandidateDraft } from '../model/candidate.js';
import { violation } from '../contracts/errors.js';
import { tokens } from '../internal/pointer.js';

export function indexSnapshot(snapshot: EffectiveIntentSnapshot, base: string,
  reject: (path: string, rule: CandidateViolationCode) => never, strictPlacement = false,
) {
  const nodes = new Map<string, StructuredIntent>(), constraints = new Map<string, IntentConstraint>(), relations = new Set<string>();
  const nodePaths = new Map<string, string>(), constraintPaths = new Map<string, string>();
  const at = (path: string, legacy = '') => strictPlacement ? path : legacy;
  const putConstraint = (c: IntentConstraint, path: string, owner?: string): void => {
    if (constraints.has(c.id)) reject(at(path + '/id'), 'DUPLICATE_ID');
    if (strictPlacement && (c.scope.type === 'global' ? undefined : c.scope.intentId) !== owner) reject(path + '/scope', 'FIELD_OWNERSHIP');
    constraints.set(c.id, c); constraintPaths.set(c.id, path);
  };
  const visit = (tree: StructuredIntent[], prefix: string): void => {
    for (const [index, n] of tree.entries()) {
      const path = prefix + '/' + index;
      if (nodes.has(n.id)) reject(at(path + '/id', '/effective/intents'), 'DUPLICATE_ID');
      nodes.set(n.id, n); nodePaths.set(n.id, path);
      n.constraints.forEach((c, i) => putConstraint(c, path + '/constraints/' + i, n.id));
      const refs = new Set<string>();
      for (const [i, r] of n.references.entries()) {
        if (refs.has(r.id)) reject(at(path + '/references/' + i + '/id', '/effective/intents'), 'DUPLICATE_ID');
        refs.add(r.id);
      }
      visit(n.children, path + '/children');
    }
  };
  visit(snapshot.intents, base + '/intents');
  snapshot.constraints.forEach((c, i) => putConstraint(c, base + '/constraints/' + i));
  for (const c of constraints.values()) {
    if (c.scope.type !== 'global') {
      const node = nodes.get(c.scope.intentId); if (!node) reject(at(constraintPaths.get(c.id)! + '/scope/intentId'), 'REFERENCE_NOT_FOUND');
      const scope = c.scope;
      if (scope.type === 'target' && !node.references.some(r => r.id === scope.referenceId)) reject(at(constraintPaths.get(c.id)! + '/scope/referenceId'), 'REFERENCE_NOT_FOUND');
    }
    if (strictPlacement && c.expression) {
      const visitExpression = (expression: StructuredExpression, path: string): void => {
        if (expression.type === 'comparison') {
          for (const side of ['left', 'right'] as const) {
            const operand = expression[side];
            if (operand.type !== 'input') continue;
            if (!nodes.has(operand.intentId)) reject(path + '/' + side + '/intentId', 'REFERENCE_NOT_FOUND');
            try {tokens(operand.path);} catch {reject(path + '/' + side + '/path', 'STRUCTURE');}
          }
        } else if (expression.type === 'not') visitExpression(expression.item, path + '/item');
        else expression.items.forEach((item, i) => visitExpression(item, path + '/items/' + i));
      };
      visitExpression(c.expression, constraintPaths.get(c.id)! + '/expression');
    }
  }
  for (const n of nodes.values()) for (const [i, r] of n.references.entries()) {
    if (r.kind === 'intent' && !nodes.has(r.ref!)) reject(at(nodePaths.get(n.id)! + '/references/' + i + '/ref'), 'REFERENCE_NOT_FOUND');
  }
  for (const [i, r] of snapshot.relations.entries()) {
    const path = base + '/relations/' + i;
    if (relations.has(r.id)) reject(at(path + '/id'), 'DUPLICATE_ID');
    relations.add(r.id);
    if (!nodes.has(r.fromId)) reject(at(path + '/fromId'), 'REFERENCE_NOT_FOUND');
    if (!nodes.has(r.toId)) reject(at(path + '/toId'), 'REFERENCE_NOT_FOUND');
  }
  return {nodes, nodePaths, constraints, constraintPaths, relations};
}

export function invariants(result: IntentResult, draft: CandidateDraft): void {
  const {nodes, constraints, relations} = indexSnapshot(result.effective, '/effective', violation);
  for (const id of result.turn.intentIds) if (!nodes.has(id)) violation('/turn/intentIds', 'REFERENCE_NOT_FOUND');
  // Withdrawal describes removal of a prior intent. Constraint removal is an
  // amendment (EX-15); a newly requested business cancellation is request
  // behavior (CL-15), rather than removal of a recognition goal.
  if (result.turn.kind === 'withdrawal' && !result.turn.changes.some(c => c.operation === 'withdraw' && (c.target.kind === 'intent' && c.effect !== 'conditional' || c.target.kind === 'unresolved' && c.effect === 'unresolved'))) violation('/kind', 'SEMANTIC_INVARIANT');
  for (const [index, c] of result.turn.changes.entries()) {
    const active = c.target.kind === 'intent' ? nodes.has(c.target.id) : c.target.kind === 'constraint' ? constraints.has(c.target.id) : c.target.kind === 'relation' ? relations.has(c.target.id) : false;
    if (c.effect !== 'applied' && c.conditionId !== undefined && !constraints.has(c.conditionId)) violation('/changes/' + index + '/conditionKey', 'REFERENCE_NOT_FOUND');
    if (c.effect === 'applied' && c.operation === 'add' && !active || c.effect === 'applied' && c.operation === 'withdraw' && active) violation('/turn/changes', 'SEMANTIC_INVARIANT');
    if (c.effect === 'applied' && c.operation !== 'withdraw' && !active) violation('/turn/changes', 'REFERENCE_NOT_FOUND');
    // An active current change must be visible in this turn's references.
    // Withdrawn objects remain in changes only, never in turn.intentIds.
    if (c.target.kind === 'intent' && active && !result.turn.intentIds.includes(c.target.id)) violation('/relatedKeys', 'SEMANTIC_INVARIANT');
    if (c.effect === 'applied') c.deltas?.forEach(d => tokens(d.path));
  }
  // The aggregate new-node count already rejects this case; locate the actual
  // operation so a caller can correct the existing object's lifecycle choice.
  const existingAdd = draft.changes.findIndex(c => c.operation === 'add' && c.effect === 'applied' && c.targetKind === 'intent' && draft.nodes.some(n => n.key === c.targetKey && n.priorRef !== null));
  if (existingAdd >= 0) violation('/changes/' + existingAdd + '/operation', 'SEMANTIC_INVARIANT');
  const added = result.turn.changes.filter(c => c.operation === 'add' && c.effect === 'applied' && c.target.kind === 'intent').map(c => c.target.kind === 'intent' ? c.target.id : '');
  if (new Set(added).size !== draft.nodes.filter(x => !x.priorRef).length) violation('/turn/changes', 'MISSING_REQUIRED');
  const fields = new Set<string>();
  for (const f of result.fieldResults) {
    const key = JSON.stringify([f.container, f.intentId, f.path]); if (fields.has(key)) violation('/fieldResults', 'DUPLICATE_ID'); fields.add(key);
    if (f.status !== 'present' && !f.explanation) violation('/fieldResults', 'MISSING_REQUIRED');
    if (f.container === 'facts' && f.intentId !== null || f.container !== 'facts' && !nodes.has(f.intentId!)) violation('/fieldResults', 'FIELD_OWNERSHIP');
  }
  const issueIds = new Set<string>();
  for (const issue of result.issues) {
    if (issueIds.has(issue.id)) violation('/issues', 'DUPLICATE_ID'); issueIds.add(issue.id);
    if (issue.intentId && !nodes.has(issue.intentId)) violation('/issues', 'REFERENCE_NOT_FOUND');
    const candidates = new Set((issue.candidates ?? []).map(c => c.id));
    if (candidates.size !== (issue.candidates ?? []).length) violation('/issues', 'DUPLICATE_ID');
    if (issue.candidates?.some(candidate => candidate.intentId && !nodes.has(candidate.intentId))) violation('/issues', 'REFERENCE_NOT_FOUND');
    if (issue.questions?.some(q => q.optionIds?.some(id => !candidates.has(id)))) violation('/issues', 'REFERENCE_NOT_FOUND');
  }
}
