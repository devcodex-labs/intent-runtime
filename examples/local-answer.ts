import {Intent, type LocalAnswerRequest} from '@devcodex/intent-runtime';

const intent = new Intent({
  language: 'zh-CN',
  schema: {type: 'object', properties: {orderId: {type: 'string'}}},
});
const request: LocalAnswerRequest = {
  fields: ['orderId'],
  clarification: {
    scopeRef: 'orders',
    bindings: [{
      ref: 'order-id',
      revision: 1,
      origin: 'declared',
      state: 'pending',
      target: {kind: 'field', location: {container: 'facts', intentId: null, field: 'orderId', path: '/orderId'}},
      issue: {category: 'data', code: 'FIELD_REQUIRED_MISSING'},
      answerForm: {kind: 'open'},
    }],
    responses: [{kind: 'value', ref: 'order-id', revision: 1, value: '000123'}],
  },
};
try {
  const result = await intent.parse(request);
  console.log(result.turn.facts.orderId);
  console.log(result.turn.clarificationResults[0]?.status);
} finally {
  await intent.dispose();
}
