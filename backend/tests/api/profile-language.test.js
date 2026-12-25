/**
 * Additional API tests for the profile, user languages and the language catalogue
 * (test IDs continue the Test Report, D-3).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer } = require('./helpers');

let api;
before(async () => { api = await startServer(); });
after(() => api.server.close());

test('TC-57 a learning language needs a valid CEFR level', async () => {
  const token = await api.login('john@example.com');
  const add = (body) => api.request('POST', '/users/me/languages', { token, body: { languageId: 3, type: 'learning', ...body } });

  const missing = await add({});
  assert.equal(missing.status, 400);
  assert.equal((await add({ level: 'D1' })).status, 400);
  assert.equal((await add({ level: 'NATIVE' })).status, 400);

  // Nothing was stored by the refused requests
  const { data } = await api.request('GET', '/users/me/languages', { token });
  assert.equal(data.languages.some((language) => language.languageId === 3), false);

  const valid = await add({ level: 'C2' });
  assert.equal(valid.status, 201);
  assert.equal(valid.data.language.level, 'C2');
});

test('TC-58 adding a language that is not in the catalogue is refused', async () => {
  const token = await api.login('john@example.com');
  const add = (languageId) => api.request('POST', '/users/me/languages', { token, body: { languageId, type: 'learning', level: 'A1' } });

  const unknown = await add(999);
  assert.equal(unknown.status, 404);
  assert.equal(unknown.code, 40401);
  // the id must be a positive integer, not a string or zero
  assert.equal((await add(0)).status, 400);
  assert.equal((await add('6')).status, 400);
});
