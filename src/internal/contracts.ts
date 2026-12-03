import { Validator, type JSONSchema } from 'schema-dsl/pure';
import { violation } from '../contracts/errors.js';
import { escapeToken, resolve } from './pointer.js';
export class ContractValidator {
  private readonly validator = new Validator({logger: false, strict: false, useDefaults: false, coerceTypes: false, removeAdditional: false, cache: false, allErrors: true});
  valid(schema: object, value: unknown): boolean {
    return this.validator.validate(schema as JSONSchema, value, {smartCoerce: false, coerce: false, format: false}).valid;
  }
  candidate(schema: object, value: unknown, path = ''): void {
    const result = this.validator.validate(schema as JSONSchema, value, {smartCoerce: false, coerce: false, format: false});
    if (result.valid) return;
    // pure Validator returns AJV errors; only expose a bounded pointer, never data.
    type SchemaError = {instancePath?: string; keyword?: string; params?: Record<string, unknown>};
    const errors = result.errors as SchemaError[] | undefined;
    // The unselected local target branch can report its kind before the
    // selected supplied branch reports the missing binding.
    const error = errors?.find(item => item.keyword === 'required' && item.params?.missingProperty === 'binding' &&
      typeof item.instancePath === 'string' && resolve(value, item.instancePath + '/target/kind').value === 'supplied') ?? errors?.[0];
    let pointer = typeof error?.instancePath === 'string' ? error.instancePath : '';
    const property = error?.keyword === 'required' ? error.params?.missingProperty : error?.keyword === 'additionalProperties' ? error.params?.additionalProperty : undefined;
    if (typeof property === 'string') pointer += '/' + escapeToken(property);
    // An explicit path identifies an opaque JSON-string slot in the original
    // candidate; decoded fragment properties are not traversable payload paths.
    violation(path || pointer, 'STRUCTURE');
  }
  close(): void { this.validator.clearCache(); }
}
