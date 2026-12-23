const { test } = require('node:test');
const assert = require('node:assert/strict');
const { HttpError, badRequest, unauthorized, forbidden, notFound, conflict } = require('../../src/utils/httpError');
const { errorHandler, notFoundHandler } = require('../../src/middleware/errorHandler');
const { ok, created } = require('../../src/utils/response');

/** Minimal stand-in for the Express response object. */
function fakeResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('UT-13 each HttpError helper sets its HTTP status and default business code', () => {
  assert.deepEqual([badRequest('x').status, badRequest('x').code], [400, 40002]);
  assert.deepEqual([unauthorized().status, unauthorized().code], [401, 40101]);
  assert.deepEqual([forbidden().status, forbidden().code], [403, 40301]);
  assert.deepEqual([notFound().status, notFound().code], [404, 40401]);
  assert.deepEqual([conflict('x').status, conflict('x').code], [409, 40901]);
  assert.equal(unauthorized('Wrong password', 40103).code, 40103);
});

test('UT-14 ok() and created() wrap data in { code: 0, message, data }', () => {
  const res = fakeResponse();
  ok(res, { id: 1 });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { code: 0, message: 'ok', data: { id: 1 } });
  created(res, { id: 2 });
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.code, 0);
});

test('UT-15 the global error handler converts every error type into the unified body', () => {
  const res = fakeResponse();
  errorHandler(new HttpError(404, 'Item not found'), {}, res);
  assert.deepEqual([res.statusCode, res.body], [404, { code: 40401, message: 'Item not found', data: null }]);

  errorHandler(badRequest('Validation failed', { email: 'email is required' }, 40001), {}, res);
  assert.deepEqual(res.body.data, { email: 'email is required' });

  errorHandler({ type: 'entity.parse.failed' }, {}, res);
  assert.deepEqual([res.statusCode, res.body.code], [400, 40003]);

  errorHandler({ code: 'SQLITE_CONSTRAINT_UNIQUE' }, {}, res);
  assert.deepEqual([res.statusCode, res.body.code], [409, 40902]);

  const originalConsoleError = console.error;
  console.error = () => {}; // the unexpected error is logged on purpose; keep the test output clean
  errorHandler(new Error('boom'), {}, res);
  console.error = originalConsoleError;
  assert.deepEqual([res.statusCode, res.body], [500, { code: 50001, message: 'Internal server error', data: null }]);

  notFoundHandler({ method: 'GET', originalUrl: '/api/x' }, res);
  assert.deepEqual([res.statusCode, res.body.code], [404, 40402]);
});
