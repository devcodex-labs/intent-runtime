import {CANDIDATE_SCHEMA, INTENT_RESULT_SCHEMA} from './generated.js';

// Private B1 projections of the shared recognition shapes. The transport
// discriminator, published schema generation and wire versions belong to B3.

const text = {type: 'string', pattern: '\\S'};
const string = {type: 'string'};
const atom = {type: 'string', minLength: 1};
const literal = (value: string) => ({const: value});
const integer = (minimum: number) => ({type: 'integer', minimum, maximum: Number.MAX_SAFE_INTEGER});
const strict = (properties: Record<string, object>, optional: string[] = []) => ({
  type: 'object', properties, required: Object.keys(properties).filter(key => !optional.includes(key)), additionalProperties: false,
});
function variants(choices: Record<string, Record<string, object>>) {
  return {
    type: 'object', required: ['kind'], properties: {kind: {enum: Object.keys(choices)}},
    allOf: Object.entries(choices).map(([kind, properties]) => ({
      if: {properties: {kind: literal(kind)}}, then: strict({kind: literal(kind), ...properties}),
    })),
  };
}
const binding = strict({scopeRef: atom, ref: atom, revision: integer(1)});
const facet = {enum: ['domain', 'action', 'target']};
const requireSuppliedBinding = {
  if: {properties: {target: {properties: {kind: literal('supplied')}}}, required: ['target']},
  then: {required: ['binding']},
};
const draftTarget = variants({
  field: {}, reference: {referenceKey: text}, facet: {facet}, constraint: {constraintKey: text}, supplied: {},
  proposedValue: {owner: variants({root: {}, intent: {}, constraint: {constraintKey: text}}), label: text},
});
const issueDraft = CANDIDATE_SCHEMA.properties.issues.items;
const questionDraft = issueDraft.properties.questions.items;
export const CLARIFICATION_CANDIDATE_SCHEMA = {
  ...CANDIDATE_SCHEMA,
  properties: {...CANDIDATE_SCHEMA.properties, issues: {...CANDIDATE_SCHEMA.properties.issues, items: {
    ...issueDraft, properties: {...issueDraft.properties,
      questions: {...issueDraft.properties.questions, items: {
        ...questionDraft, properties: {...questionDraft.properties, key: text}, required: [...questionDraft.required, 'key'],
      }},
      clarification: {...strict({target: draftTarget, binding, questionKey: text}, ['binding']), ...requireSuppliedBinding},
    },
  }}},
};

const resultTarget = variants({
  field: {location: strict({container: {enum: ['facts', 'inputs', 'extensions']}, intentId: {anyOf: [string, {type: 'null'}]}, field: string, path: string})},
  reference: {intentId: string, referenceId: string}, facet: {intentId: string, facet}, constraint: {constraintId: string},
  supplied: {label: text}, proposedValue: {owner: variants({root: {}, intent: {id: string}, constraint: {id: string}}), label: text},
});
const basis = {enum: ['formal', 'declared', 'proposed']};
const questionIndex = integer(0);
const resultIssue = INTENT_RESULT_SCHEMA.properties.issues.items;
export const CLARIFICATION_RESULT_SCHEMA = {
  ...INTENT_RESULT_SCHEMA,
  properties: {...INTENT_RESULT_SCHEMA.properties, issues: {...INTENT_RESULT_SCHEMA.properties.issues, items: {
    ...resultIssue, properties: {...resultIssue.properties, clarification: {
      ...strict({target: resultTarget, basis, questionIndex, binding}, ['binding']), ...requireSuppliedBinding,
    }},
  }}},
};

const answerRef = strict({kind: literal('answer'), ...binding.properties});
const address = {container: {enum: ['inputs', 'facts', 'extensions']}, field: string};
const answerDraft = strict({answerRef,
  field: strict({ownerKey: {anyOf: [string, {type: 'null'}]}, ...address}),
  interpretation: strict({explanation: text, sources: {...issueDraft.properties.sources, minItems: 1}, optionId: atom}, ['optionId']),
}, ['field', 'interpretation']);
export const BOUND_CANDIDATE_SCHEMA = {...CLARIFICATION_CANDIDATE_SCHEMA, properties: {
  ...CLARIFICATION_CANDIDATE_SCHEMA.properties, answers: {type: 'array', items: answerDraft},
}};

const turn = INTENT_RESULT_SCHEMA.properties.turn;
const results = {type: 'array', items: strict({answerRef,
  status: {enum: ['resolved', 'unresolved', 'declined']}, selectedOptionId: atom,
  fieldEffect: strict({fieldResultPointer: string, valuePointer: string}),
}, ['selectedOptionId', 'fieldEffect'])};
const textTurn = {...turn, properties: {...turn.properties, clarificationResults: results}, required: [...turn.required, 'clarificationResults']};
export const BOUND_TEXT_RESULT_SCHEMA = {...CLARIFICATION_RESULT_SCHEMA,
  properties: {...CLARIFICATION_RESULT_SCHEMA.properties, turn: textTurn},
};
const {input: _input, ...localProperties} = BOUND_TEXT_RESULT_SCHEMA.properties;
const {normalizedInput: _normalized, ...localTurn} = textTurn.properties;
export const LOCAL_ANSWER_RESULT_SCHEMA = {...BOUND_TEXT_RESULT_SCHEMA,
  required: BOUND_TEXT_RESULT_SCHEMA.required.filter(key => key !== 'input'),
  properties: {...localProperties, turn: {...textTurn, required: textTurn.required.filter(key => key !== 'normalizedInput'),
    properties: {...localTurn, kind: literal('answer'), changes: {type: 'array', maxItems: 0}},
  }},
};
