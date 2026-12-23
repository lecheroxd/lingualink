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

test('TC-42 polling after a message ID returns only newer messages', async () => {
  const token = await api.login('hana@example.com');
  const send = (content) => api.request('POST', '/connections/5/messages', { token, body: { content } });
  const first = await send('Cursor first');
  const second = await send('Cursor second');
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const poll = await api.request('GET', `/connections/5/messages?afterId=${first.data.message.id}`, { token });
  assert.equal(poll.status, 200);
  assert.ok(poll.data.messages.some((message) => message.id === second.data.message.id));
  assert.ok(poll.data.messages.every((message) => message.id > first.data.message.id));
});

test('TC-43 deleting a message removes it and a second deletion returns 404', async () => {
  const token = await api.login('hana@example.com');
  const sent = await api.request('POST', '/connections/5/messages', { token, body: { content: 'Delete me' } });
  assert.equal(sent.status, 201);
  const id = sent.data.message.id;
  assert.equal((await api.request('DELETE', `/messages/${id}`, { token })).status, 204);
  assert.equal((await api.request('DELETE', `/messages/${id}`, { token })).status, 404);
  const history = await api.request('GET', '/connections/5/messages', { token });
  assert.ok(history.data.messages.every((message) => message.id !== id));
});

test('TC-44 a user cannot report their own account', async () => {
  const token = await api.login('hana@example.com');
  const response = await api.request('POST', '/reports', { token, body: { reportedUserId: 7, reason: 'spam' } });
  assert.equal(response.status, 400);
  assert.equal(response.message, 'You cannot report yourself');
});

test('TC-45 a second open report about the same user is rejected', async () => {
  const token = await api.login('hana@example.com');
  const body = { reportedUserId: 4, reason: 'spam' };
  assert.equal((await api.request('POST', '/reports', { token, body })).status, 201);
  const duplicate = await api.request('POST', '/reports', { token, body });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.message, 'You already have an open report about this user');
});

test('TC-46 regular users cannot review or delete reports', async () => {
  const token = await api.login('hana@example.com');
  assert.equal((await api.request('GET', '/admin/reports', { token })).status, 403);
  assert.equal((await api.request('PUT', '/admin/reports/1', { token, body: { status: 'resolved' } })).status, 403);
  assert.equal((await api.request('DELETE', '/admin/reports/1', { token })).status, 403);
});

test('TC-47 report filters and resolution timestamps follow status changes', async () => {
  const reporter = await api.login('sofia@example.com');
  const created = await api.request('POST', '/reports', { token: reporter, body: { reportedUserId: 4, reason: 'spam' } });
  assert.equal(created.status, 201);
  const id = created.data.report.id;
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const open = await api.request('GET', '/admin/reports?status=open', { token: admin });
  assert.ok(open.data.reports.some((item) => item.id === id));
  const resolved = await api.request('PUT', `/admin/reports/${id}`, { token: admin, body: { status: 'resolved' } });
  assert.equal(resolved.status, 200);
  assert.ok(resolved.data.report.resolvedAt);
  const resolvedList = await api.request('GET', '/admin/reports?status=resolved', { token: admin });
  assert.ok(resolvedList.data.reports.some((item) => item.id === id));
  const reopened = await api.request('PUT', `/admin/reports/${id}`, { token: admin, body: { status: 'open' } });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.data.report.resolvedAt, null);
});
