/** Focused API regression tests for messaging and user reports. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer } = require('./helpers');

let api;
before(async () => { api = await startServer(); });
after(() => api.server.close());

test('TC-37 sending an empty message is rejected without creating one', async () => {
  const token = await api.login('hana@example.com');
  const beforeList = await api.request('GET', '/connections/5/messages', { token });
  for (const content of [undefined, '', '   ']) {
    const body = content === undefined ? {} : { content };
    const response = await api.request('POST', '/connections/5/messages', { token, body });
    assert.equal(response.status, 400);
    assert.equal(response.data.content, 'content is required');
  }
  const afterList = await api.request('GET', '/connections/5/messages', { token });
  assert.equal(afterList.data.messages.length, beforeList.data.messages.length);
});

