import { parentPort } from 'node:worker_threads';
import type { SettlementTask, ValidationTask, ValidationReply } from './runner.js';
import { Definition } from './compile.js';
import { BusinessValidator, ValidationBudget, proveField } from './validate.js';
import { checkFields } from './fields.js';
import { fail, IntentError } from '../contracts/errors.js';
import { tokens } from '../internal/pointer.js';
import { settleScope } from './settlement.js';
import {ContractValidator} from '../internal/contracts.js';
import {checkExpressions} from './expressions.js';
const validator = new BusinessValidator();
const contracts = new ContractValidator();
parentPort!.on('message', (task: ValidationTask | SettlementTask) => {
  const budget = new ValidationBudget(task.maxChecks); budget.used = task.used;
  try {
    const schema = task.schema ? new Definition(task.schema, task.maxSchemaBytes, task.maxDepth) : undefined;
    const extension = task.extension ? new Definition(task.extension, task.maxSchemaBytes, task.maxDepth) : undefined;
    if ('local' in task) {
      for (const {location, path} of task.coordinates) {
        const spec = location.container === 'extensions' ? extension : schema;
        if (!spec?.fields.includes(location.field)) continue;
        budget.take();
        if (spec.coordinate(tokens(location.path), task.maxDepth, (rule, name) => validator.validate(rule, name, budget).valid) === 'forbidden') fail('INPUT_INVALID', 'input', path);
      }
      for (const {location, path, values} of task.knownNulls) {
        const spec = location.container === 'extensions' ? extension : schema;
        if (!spec?.fields.includes(location.field) || proveField(spec, spec.plan(location.field, Object.keys(values)), values, new Map(), validator, budget).status === 'valid') {
          fail('INPUT_INVALID', 'input', path);
        }
      }
      const local = task.local.map(scope => settleScope(scope, scope.container === 'extensions' ? extension : schema, validator, budget));
      const reply: ValidationReply = {local, values: [], issues: [], used: budget.used, expressions: [], inputPaths: []};
      parentPort!.postMessage({reply, used: budget.used}); return;
    }
    const checked = checkFields(task.draft, task.materials, schema, extension, task.selection, task.extensions, validator, budget, task.maxBytes, task.maxDepth, task.clarification, task.answerValues);
    const expressions = checkExpressions(task.draft, task.materials, schema, contracts, task.maxBytes, task.maxDepth);
    const reply: ValidationReply = {...checked, ...expressions, used: budget.used}; parentPort!.postMessage({reply});
  } catch (cause) {
    const error = cause instanceof IntentError && !['SCHEMA_INVALID', 'SCHEMA_UNSUPPORTED_FOR_EXTRACTION', 'CONFIG_INVALID'].includes(cause.code) ? cause : new IntentError('INTERNAL_PROCESSING_FAILED', {stage: 'validation'});
    parentPort!.postMessage({error: error.toJSON(), used: budget.used});
  }
});
