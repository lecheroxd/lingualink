/** Additional API regressions for message input and report review rules. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer } = require('./helpers');

let api;
before(async () => { api = await startServer(); });
after(() => api.server.close());

test('TC-48 message content is trimmed before it is stored', async () => {
  const token = await api.login('hana@example.com');
  const response = await api.request('POST', '/connections/5/messages', {
    token, body: { content: '  Hello Kenji!  ' },
  });
  assert.equal(response.status, 201);
  assert.equal(response.data.message.content, 'Hello Kenji!');
  const history = await api.request('GET', '/connections/5/messages', { token });
  assert.equal(history.data.messages.find((item) => item.id === response.data.message.id).content, 'Hello Kenji!');
});

test('TC-49 edited content is trimmed and the edited flag is set', async () => {
  const token = await api.login('hana@example.com');
  const sent = await api.request('POST', '/connections/5/messages', { token, body: { content: 'Before edit' } });
  assert.equal(sent.status, 201);
  const response = await api.request('PUT', `/messages/${sent.data.message.id}`, {
    token, body: { content: '  After edit  ' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.data.message.content, 'After edit');
  assert.equal(response.data.message.isEdited, true);
});

test('TC-50 non-string message content is rejected', async () => {
  const token = await api.login('hana@example.com');
  for (const content of [123, true, [], {}]) {
    const response = await api.request('POST', '/connections/5/messages', { token, body: { content } });
    assert.equal(response.status, 400);
    assert.equal(response.data.content, 'content must be a string');
  }
});

test('TC-51 a recipient cannot delete a message sent by their partner', async () => {
  const hana = await api.login('hana@example.com');
  const kenji = await api.login('kenji@example.com');
  const sent = await api.request('POST', '/connections/5/messages', { token: hana, body: { content: 'Keep this' } });
  assert.equal(sent.status, 201);
  const id = sent.data.message.id;
  assert.equal((await api.request('DELETE', `/messages/${id}`, { token: kenji })).status, 403);
  const history = await api.request('GET', '/connections/5/messages', { token: hana });
  assert.ok(history.data.messages.some((item) => item.id === id));
});

test('TC-52 message polling rejects malformed afterId values', async () => {
  const token = await api.login('hana@example.com');
  for (const afterId of ['abc', '-1', '1.5', '5junk', '', '999999999999999999999', '1&afterId=2']) {
    const response = await api.request('GET', `/connections/5/messages?afterId=${afterId}`, { token });
    assert.equal(response.status, 400, `afterId=${afterId}`);
    assert.equal(response.message, 'afterId must be a non-negative integer');
  }
  assert.equal((await api.request('GET', '/connections/5/messages?afterId=0', { token })).status, 200);
});

test('TC-53 a declined connection cannot be used for chat', async () => {
  const sofia = await api.login('sofia@example.com');
  const john = await api.login('john@example.com');
  for (const token of [sofia, john]) {
    assert.equal((await api.request('GET', '/connections/6/messages', { token })).status, 403);
    assert.equal((await api.request('POST', '/connections/6/messages', { token, body: { content: 'Hello' } })).status, 403);
  }
});

test('TC-54 reports cannot target a missing user or the administrator', async () => {
  const token = await api.login('hana@example.com');
  for (const reportedUserId of [9999, 1]) {
    const response = await api.request('POST', '/reports', { token, body: { reportedUserId, reason: 'spam' } });
    assert.equal(response.status, 404);
    assert.equal(response.message, 'User not found');
  }
});

test('TC-55 report reason and details limits are enforced', async () => {
  const token = await api.login('kenji@example.com');
  const base = { reportedUserId: 4 };
  const invalidReason = await api.request('POST', '/reports', { token, body: { ...base, reason: 'unknown' } });
  assert.equal(invalidReason.status, 400);
  assert.ok(invalidReason.data.reason);
  const tooLong = await api.request('POST', '/reports', {
    token, body: { ...base, reason: 'spam', details: 'd'.repeat(501) },
  });
  assert.equal(tooLong.status, 400);
  assert.ok(tooLong.data.details);
  const valid = await api.request('POST', '/reports', {
    token, body: { ...base, reason: 'spam', details: 'd'.repeat(500) },
  });
  assert.equal(valid.status, 201);
  assert.equal(valid.data.report.details.length, 500);
});

test('TC-56 invalid administrator report updates preserve the report', async () => {
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const reports = await api.request('GET', '/admin/reports', { token: admin });
  const original = reports.data.reports.find((item) => item.id === 1);
  assert.ok(original);
  for (const body of [{}, { status: 'unknown' }, { adminNote: 'n'.repeat(501) }]) {
    assert.equal((await api.request('PUT', '/admin/reports/1', { token: admin, body })).status, 400);
  }
  const after = await api.request('GET', '/admin/reports', { token: admin });
  const unchanged = after.data.reports.find((item) => item.id === 1);
  assert.equal(unchanged.status, original.status);
  assert.equal(unchanged.adminNote, original.adminNote);
});
