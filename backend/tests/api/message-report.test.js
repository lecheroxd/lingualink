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

test('TC-38 a blank edit is rejected and preserves the original message', async () => {
  const token = await api.login('hana@example.com');
  const sent = await api.request('POST', '/connections/5/messages', { token, body: { content: 'Original text' } });
  assert.equal(sent.status, 201);
  const id = sent.data.message.id;
  const edited = await api.request('PUT', `/messages/${id}`, { token, body: { content: '   ' } });
  assert.equal(edited.status, 400);
  assert.equal(edited.data.content, 'content is required');
  const history = await api.request('GET', '/connections/5/messages', { token });
  const message = history.data.messages.find((item) => item.id === id);
  assert.equal(message.content, 'Original text');
  assert.equal(message.isEdited, false);
});

test('TC-39 an outsider cannot send a message to an accepted connection', async () => {
  const outsider = await api.login('youssef@example.com');
  const response = await api.request('POST', '/connections/5/messages', { token: outsider, body: { content: 'Intrusion' } });
  assert.equal(response.status, 403);
  const member = await api.login('hana@example.com');
  const history = await api.request('GET', '/connections/5/messages', { token: member });
  assert.ok(history.data.messages.every((message) => message.content !== 'Intrusion'));
});

test('TC-40 a pending connection has no readable chat history', async () => {
  const sender = await api.login('liwei@example.com');
  const receiver = await api.login('youssef@example.com');
  assert.equal((await api.request('GET', '/connections/2/messages', { token: sender })).status, 403);
  assert.equal((await api.request('GET', '/connections/2/messages', { token: receiver })).status, 403);
});

test('TC-41 reading a chat marks only incoming messages as read', async () => {
  const hana = await api.login('hana@example.com');
  const kenji = await api.login('kenji@example.com');
  const sent = await api.request('POST', '/connections/5/messages', { token: hana, body: { content: 'Read receipt check' } });
  assert.equal(sent.status, 201);
  const id = sent.data.message.id;
  const senderView = await api.request('GET', '/connections/5/messages', { token: hana });
  assert.equal(senderView.data.messages.find((message) => message.id === id).readAt, null);
  const receiverView = await api.request('GET', '/connections/5/messages', { token: kenji });
  assert.ok(receiverView.data.messages.find((message) => message.id === id).readAt);
});

