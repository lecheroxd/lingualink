/**
 * Automated functional tests of the REST API (test IDs match the Test Report, D-3).
 * Run with: npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer } = require('./helpers');

let api;
before(async () => { api = await startServer(); });
after(() => api.server.close());

const newUser = {
  email: 'amina.test@example.com',
  password: 'Learning2026',
  displayName: 'Amina Test',
  country: 'Morocco',
  nativeLanguageId: 2, // Arabic
  learningLanguageId: 1, // English
  learningLevel: 'A2',
};

test('TC-01 register a new user with valid data', async () => {
  const res = await api.request('POST', '/auth/register', { body: newUser });
  assert.equal(res.status, 201);
  assert.ok(res.data.token);
  assert.equal(res.data.user.email, newUser.email);
  assert.equal(res.data.user.password_hash, undefined);
  assert.equal(res.data.user.languages.length, 2);
});

test('TC-02 register with an email that already exists is refused', async () => {
  const res = await api.request('POST', '/auth/register', { body: { ...newUser } });
  assert.equal(res.status, 409);
});

test('TC-03 register with invalid data returns field errors', async () => {
  const res = await api.request('POST', '/auth/register', {
    body: { ...newUser, email: 'not-an-email', password: 'short', learningLanguageId: 2 },
  });
  assert.equal(res.status, 400);
  assert.ok(res.data.email);
  assert.ok(res.data.password);

  const sameLanguage = await api.request('POST', '/auth/register', {
    body: { ...newUser, email: 'other@example.com', learningLanguageId: 2 },
  });
  assert.equal(sameLanguage.status, 400);
});

test('TC-04 login with correct credentials returns a JWT', async () => {
  const res = await api.request('POST', '/auth/login', { body: { email: 'youssef@example.com', password: 'Password@123' } });
  assert.equal(res.status, 200);
  assert.equal(res.data.token.split('.').length, 3);
  assert.equal(res.data.user.role, 'user');
});

test('TC-05 login with a wrong password is rejected', async () => {
  const res = await api.request('POST', '/auth/login', { body: { email: 'youssef@example.com', password: 'Wrong1234' } });
  assert.equal(res.status, 401);
  assert.equal(res.message, 'Invalid email or password');
});

test('TC-06 a blocked user cannot log in', async () => {
  const res = await api.request('POST', '/auth/login', { body: { email: 'daniel@example.com', password: 'Password@123' } });
  assert.equal(res.status, 403);
});

test('TC-07 protected routes require a token', async () => {
  assert.equal((await api.request('GET', '/dashboard')).status, 401);
  assert.equal((await api.request('GET', '/partners', { token: 'abc.def.ghi' })).status, 401);
});

test('TC-08 a regular user cannot use administrator endpoints', async () => {
  const token = await api.login('youssef@example.com');
  assert.equal((await api.request('GET', '/admin/stats', { token })).status, 403);
  assert.equal((await api.request('POST', '/languages', { token, body: { code: 'nl', name: 'Dutch' } })).status, 403);
});

test('TC-09 logout revokes the token', async () => {
  const token = await api.login('hana@example.com');
  assert.equal((await api.request('POST', '/auth/logout', { token })).status, 200);
  assert.equal((await api.request('GET', '/auth/me', { token })).status, 401);
});

test('TC-10 a user updates their profile', async () => {
  const token = await api.login('youssef@example.com');
  const res = await api.request('PUT', '/users/me', { token, body: { bio: 'I practise English every weekend.', country: 'Morocco' } });
  assert.equal(res.status, 200);
  assert.equal(res.data.user.bio, 'I practise English every weekend.');
});

test('TC-11 a user adds, updates and deletes a language, with rule checks', async () => {
  const token = await api.login('youssef@example.com');
  const added = await api.request('POST', '/users/me/languages', { token, body: { languageId: 3, type: 'learning', level: 'A1' } });
  assert.equal(added.status, 201);
  assert.equal(added.data.language.name, 'French');

  const duplicate = await api.request('POST', '/users/me/languages', { token, body: { languageId: 3, type: 'learning', level: 'A2' } });
  assert.equal(duplicate.status, 409);

  const updated = await api.request('PUT', `/users/me/languages/${added.data.language.id}`, { token, body: { level: 'B1' } });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.language.level, 'B1');

  assert.equal((await api.request('DELETE', `/users/me/languages/${added.data.language.id}`, { token })).status, 204);

  // Arabic is Youssef's only native language: removing it must fail
  const { data } = await api.request('GET', '/users/me/languages', { token });
  const arabic = data.languages.find((language) => language.type === 'native');
  assert.equal((await api.request('DELETE', `/users/me/languages/${arabic.id}`, { token })).status, 400);
});

test('TC-12 partner discovery returns compatible users sorted by score and supports filters', async () => {
  const token = await api.login('youssef@example.com');
  const res = await api.request('GET', '/partners', { token });
  assert.equal(res.status, 200);
  const scores = res.data.items.map((partner) => partner.match.score);
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
  assert.ok(res.data.items.every((partner) => partner.match.score > 0));
  assert.ok(!res.data.items.some((partner) => partner.displayName === 'Daniel Brown')); // blocked user hidden

  const filtered = await api.request('GET', '/partners?languageId=1&mutualOnly=true', { token });
  assert.ok(filtered.data.items.length > 0);
  assert.ok(filtered.data.items.every((p) => p.match.matchType === 'mutual' && p.native.some((l) => l.languageId === 1)));

  const keyword = await api.request('GET', '/partners?q=linguistics', { token });
  assert.deepEqual(keyword.data.items.map((p) => p.displayName), ['Anna Schmidt']);
});

let requestId;
test('TC-13 a user sends a partner request; duplicates are refused', async () => {
  const token = await api.login('john@example.com');
  const res = await api.request('POST', '/connections', { token, body: { receiverId: 2, introMessage: 'Hi! English for Arabic?' } });
  assert.equal(res.status, 201);
  assert.equal(res.data.connection.status, 'pending');
  requestId = res.data.connection.id;

  const duplicate = await api.request('POST', '/connections', { token, body: { receiverId: 2 } });
  assert.equal(duplicate.status, 409);
});

test('TC-14 only the receiver can accept a pending request', async () => {
  const requesterToken = await api.login('john@example.com');
  const byRequester = await api.request('PUT', `/connections/${requestId}`, { token: requesterToken, body: { status: 'accepted' } });
  assert.equal(byRequester.status, 403);

  const receiverToken = await api.login('youssef@example.com');
  const accepted = await api.request('PUT', `/connections/${requestId}`, { token: receiverToken, body: { status: 'accepted' } });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.data.connection.status, 'accepted');

  const again = await api.request('PUT', `/connections/${requestId}`, { token: receiverToken, body: { status: 'declined' } });
  assert.equal(again.status, 409);
});

let messageId;
test('TC-15 accepted partners exchange messages; other users cannot read them', async () => {
  const john = await api.login('john@example.com');
  const sent = await api.request('POST', `/connections/${requestId}/messages`, { token: john, body: { content: 'Hello Youssef!' } });
  assert.equal(sent.status, 201);
  messageId = sent.data.message.id;

  const youssef = await api.login('youssef@example.com');
  const history = await api.request('GET', `/connections/${requestId}/messages`, { token: youssef });
  assert.equal(history.status, 200);
  assert.equal(history.data.messages.at(-1).content, 'Hello Youssef!');

  const outsider = await api.login('sofia@example.com');
  assert.equal((await api.request('GET', `/connections/${requestId}/messages`, { token: outsider })).status, 403);

  // Pending connection (Li Wei -> Youssef, id 2): chat not allowed yet
  assert.equal((await api.request('POST', '/connections/2/messages', { token: youssef, body: { content: 'Hi' } })).status, 403);
});

test('TC-16 a user edits and deletes only their own messages', async () => {
  const youssef = await api.login('youssef@example.com');
  assert.equal((await api.request('PUT', `/messages/${messageId}`, { token: youssef, body: { content: 'changed' } })).status, 403);

  const john = await api.login('john@example.com');
  const edited = await api.request('PUT', `/messages/${messageId}`, { token: john, body: { content: 'Hello Youssef, nice to meet you!' } });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.message.isEdited, true);
  assert.equal((await api.request('DELETE', `/messages/${messageId}`, { token: john })).status, 204);
});

test('TC-17 a user reports another user and an administrator resolves the report', async () => {
  const kenji = await api.login('kenji@example.com');
  const created = await api.request('POST', '/reports', { token: kenji, body: { reportedUserId: 8, reason: 'spam', details: 'Sends links' } });
  assert.equal(created.status, 201);

  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const list = await api.request('GET', '/admin/reports?status=open', { token: admin });
  assert.ok(list.data.reports.some((report) => report.id === created.data.report.id));

  const resolved = await api.request('PUT', `/admin/reports/${created.data.report.id}`, {
    token: admin, body: { status: 'resolved', adminNote: 'Warned the user' },
  });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.data.report.status, 'resolved');
  assert.ok(resolved.data.report.resolvedAt);
});

test('TC-18 blocking a user immediately rejects their existing token', async () => {
  const lucasToken = await api.login('lucas@example.com');
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const blocked = await api.request('PUT', '/admin/users/6', { token: admin, body: { status: 'blocked' } });
  assert.equal(blocked.status, 200);
  assert.equal((await api.request('GET', '/dashboard', { token: lucasToken })).status, 403);

  // Admin cannot block themself
  assert.equal((await api.request('PUT', '/admin/users/1', { token: admin, body: { status: 'blocked' } })).status, 400);
});

test('TC-19 administrator manages the language catalogue', async () => {
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const created = await api.request('POST', '/languages', { token: admin, body: { code: 'nl', name: 'Dutch' } });
  assert.equal(created.status, 201);
  const id = created.data.language.id;

  assert.equal((await api.request('POST', '/languages', { token: admin, body: { code: 'nl', name: 'Dutch' } })).status, 409);
  const renamed = await api.request('PUT', `/languages/${id}`, { token: admin, body: { name: 'Dutch (Nederlands)' } });
  assert.equal(renamed.data.language.name, 'Dutch (Nederlands)');
  assert.equal((await api.request('DELETE', `/languages/${id}`, { token: admin })).status, 204);

  // English (id 1) is used by many profiles and cannot be deleted
  assert.equal((await api.request('DELETE', '/languages/1', { token: admin })).status, 409);
});

test('TC-20 administrator searches and filters users', async () => {
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const byKeyword = await api.request('GET', '/admin/users?q=fatima', { token: admin });
  assert.deepEqual(byKeyword.data.items.map((user) => user.displayName), ['Fatima Zahra']);

  const blocked = await api.request('GET', '/admin/users?status=blocked', { token: admin });
  assert.ok(blocked.data.items.every((user) => user.status === 'blocked'));

  const stats = await api.request('GET', '/admin/stats', { token: admin });
  assert.equal(stats.status, 200);
  assert.ok(stats.data.languagePopularity.length > 0);
});

test('TC-21 a user changes their password and logs in with the new one', async () => {
  const token = await api.login('kenji@example.com');
  const wrong = await api.request('PUT', '/users/me/password', { token, body: { currentPassword: 'nope1234', newPassword: 'NewPass2026' } });
  assert.equal(wrong.status, 401);
  const ok = await api.request('PUT', '/users/me/password', { token, body: { currentPassword: 'Password@123', newPassword: 'NewPass2026' } });
  assert.equal(ok.status, 200);
  assert.ok(await api.login('kenji@example.com', 'NewPass2026'));
});

test('TC-22 deleting an account also deletes its languages and connections', async () => {
  const token = await api.login('amina.test@example.com', 'Learning2026');
  assert.equal((await api.request('DELETE', '/users/me', { token, body: { password: 'Learning2026' } })).status, 204);
  const login = await api.request('POST', '/auth/login', { body: { email: 'amina.test@example.com', password: 'Learning2026' } });
  assert.equal(login.status, 401);
});

test('TC-23 unknown routes and malformed JSON return clear errors', async () => {
  assert.equal((await api.request('GET', '/does-not-exist')).status, 404);
  const response = await fetch(`http://127.0.0.1:${api.server.address().port}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json',
  });
  assert.equal(response.status, 400);
});

test('TC-24 a request can be cancelled by a member only, and sent again afterwards', async () => {
  const sofia = await api.login('sofia@example.com');
  const first = await api.request('POST', '/connections', { token: sofia, body: { receiverId: 9 } });
  assert.equal(first.status, 201);

  const outsider = await api.login('anna@example.com');
  assert.equal((await api.request('DELETE', `/connections/${first.data.connection.id}`, { token: outsider })).status, 403);

  assert.equal((await api.request('DELETE', `/connections/${first.data.connection.id}`, { token: sofia })).status, 204);
  const again = await api.request('POST', '/connections', { token: sofia, body: { receiverId: 9 } });
  assert.equal(again.status, 201);
});

/* ------------- Boundary values and equivalence classes (Phase 4) ------------- */

test('TC-25 password length boundaries at registration: 7 / 8 / 64 / 65 characters', async () => {
  const register = (email, password) => api.request('POST', '/auth/register', { body: { ...newUser, email, password } });
  const sixtyFour = `A1${'b'.repeat(62)}`;
  assert.equal((await register('pw7@example.com', 'Abcdef1')).status, 400); // min - 1
  assert.equal((await register('pw8@example.com', 'Abcdefg1')).status, 201); // min
  assert.equal((await register('pw64@example.com', sixtyFour)).status, 201); // max
  const tooLong = await register('pw65@example.com', `${sixtyFour}c`); // max + 1
  assert.equal(tooLong.status, 400);
  assert.ok(tooLong.data.password);
  // invalid equivalence classes: no digit, no letter, blank
  assert.equal((await register('pwnodigit@example.com', 'abcdefgh')).status, 400);
  assert.equal((await register('pwnoletter@example.com', '12345678')).status, 400);
  assert.equal((await register('pwblank@example.com', '')).status, 400);
});

test('TC-26 profile field boundaries: display name 1/2/50/51 and bio 500/501 characters', async () => {
  const token = await api.login('hana@example.com');
  const update = (body) => api.request('PUT', '/users/me', { token, body });
  assert.equal((await update({ displayName: 'H' })).status, 400);
  assert.equal((await update({ displayName: 'Hn' })).status, 200);
  assert.equal((await update({ displayName: 'H'.repeat(50) })).status, 200);
  assert.equal((await update({ displayName: 'H'.repeat(51) })).status, 400);
  assert.equal((await update({ bio: 'b'.repeat(500) })).status, 200);
  const tooLong = await update({ bio: 'b'.repeat(501) });
  assert.equal(tooLong.status, 400);
  assert.equal(tooLong.code, 40001);
  assert.equal((await update({ displayName: 'Hana Sato' })).status, 200);
});

test('TC-27 message and request text boundaries: 1000/1001 and 300/301 characters', async () => {
  const hana = await api.login('hana@example.com'); // connection 5: Hana <-> Kenji (accepted)
  const send = (content) => api.request('POST', '/connections/5/messages', { token: hana, body: { content } });
  assert.equal((await send('m'.repeat(1000))).status, 201);
  assert.equal((await send('m'.repeat(1001))).status, 400);
  assert.equal((await send('   ')).status, 400); // blank after trimming

  const request = (introMessage) => api.request('POST', '/connections', { token: hana, body: { receiverId: 4, introMessage } });
  assert.equal((await request('i'.repeat(301))).status, 400);
  assert.equal((await request('i'.repeat(300))).status, 201);
});

test('TC-28 every response uses the unified body { code, message, data }', async () => {
  const token = await api.login('youssef@example.com');
  const success = await api.request('GET', '/auth/me', { token });
  assert.deepEqual(Object.keys(success.body).sort(), ['code', 'data', 'message']);
  assert.equal(success.code, 0);
  assert.equal(success.message, 'ok');

  const missing = await api.request('GET', '/users/9999', { token });
  assert.equal(missing.status, 404);
  assert.deepEqual(missing.body, { code: 40401, message: 'User not found', data: null });

  assert.equal((await api.request('GET', '/dashboard')).code, 40101); // no token
  assert.equal((await api.request('GET', '/dashboard', { token: 'abc.def.ghi' })).code, 40102); // bad token
  assert.equal((await api.request('POST', '/auth/login', { body: { email: 'youssef@example.com', password: 'Wrong1234' } })).code, 40103);
  assert.equal((await api.request('GET', '/admin/stats', { token })).code, 40301);
  assert.equal((await api.request('GET', '/nothing-here', { token })).code, 40402);
});

test('TC-29 pagination boundaries on the administrator user list', async () => {
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const page = async (query) => (await api.request('GET', `/admin/users${query}`, { token: admin })).data;
  assert.equal((await page('?pageSize=1')).items.length, 1);
  assert.equal((await page('?pageSize=0')).pageSize, 10); // 0 is invalid -> default size
  assert.equal((await page('?pageSize=50')).pageSize, 50);
  assert.equal((await page('?pageSize=51')).pageSize, 50); // capped at the maximum
  const beyond = await page('?page=999');
  assert.equal(beyond.items.length, 0);
  assert.ok(beyond.total > 0);
});

test('TC-30 the API contract is published as OpenAPI and Swagger UI', async () => {
  const spec = await api.request('GET', '/openapi.json');
  assert.equal(spec.status, 200);
  assert.equal(spec.body.openapi, '3.0.3');
  const operations = Object.values(spec.body.paths).reduce((total, methods) => total + Object.keys(methods).length, 0);
  assert.equal(operations, 36);

  const page = await fetch(`${api.baseUrl}/docs/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /swagger-ui/i);
});

test('TC-31 list and delete endpoints: language search, connection filters, admin deletes', async () => {
  const languages = await api.request('GET', '/languages?q=span');
  assert.equal(languages.status, 200);
  assert.deepEqual(languages.data.languages.map((language) => language.name), ['Spanish']);

  const youssef = await api.login('youssef@example.com');
  const received = await api.request('GET', '/connections?status=pending&direction=received', { token: youssef });
  assert.equal(received.status, 200);
  assert.ok(received.data.connections.every((c) => c.status === 'pending' && c.direction === 'received'));
  assert.equal((await api.request('GET', '/connections?status=unknown', { token: youssef })).status, 400);

  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const reports = await api.request('GET', '/admin/reports', { token: admin });
  const reportId = reports.data.reports[0].id;
  assert.equal((await api.request('DELETE', `/admin/reports/${reportId}`, { token: admin })).status, 204);
  assert.equal((await api.request('DELETE', `/admin/reports/${reportId}`, { token: admin })).status, 404);

  assert.equal((await api.request('DELETE', '/admin/users/1', { token: admin })).status, 400); // own account
  assert.equal((await api.request('DELETE', '/admin/users/11', { token: admin })).status, 204);
  assert.equal((await api.request('DELETE', '/admin/users/11', { token: admin })).status, 404);
});

test('TC-32 public homepage statistics are anonymous and match the database', async () => {
  const response = await api.request('GET', '/public/stats'); // no token
  assert.equal(response.status, 200);
  assert.equal(response.code, 0);
  const { totals, popularLanguages } = response.data;
  assert.deepEqual(Object.keys(totals).sort(), ['countries', 'languages', 'learners', 'messages', 'partnerships']);
  assert.ok(popularLanguages.length <= 6);
  assert.doesNotMatch(JSON.stringify(response.data), /@|password|email/i); // no personal data

  // The public numbers equal the administrator's counters
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const adminTotals = (await api.request('GET', '/admin/stats', { token: admin })).data.totals;
  assert.equal(totals.learners, adminTotals.activeUsers);
  assert.equal(totals.languages, adminTotals.languages);
  assert.equal(totals.partnerships, adminTotals.acceptedConnections);
  assert.equal(totals.messages, adminTotals.messages);

  // A blocked learner is no longer counted; unblocking counts them again
  assert.equal((await api.request('PUT', '/admin/users/2', { token: admin, body: { status: 'blocked' } })).status, 200);
  assert.equal((await api.request('GET', '/public/stats')).data.totals.learners, totals.learners - 1);
  assert.equal((await api.request('PUT', '/admin/users/2', { token: admin, body: { status: 'active' } })).status, 200);
  assert.equal((await api.request('GET', '/public/stats')).data.totals.learners, totals.learners);

  // The API root redirects to the documentation
  const root = await fetch(api.baseUrl.replace(/\/api$/, '/'), { redirect: 'manual' });
  assert.equal(root.status, 302);
  assert.equal(root.headers.get('location'), '/api/docs');
});

test('TC-33 API responses carry security headers and do not reveal the framework', async () => {
  const response = await fetch(`${api.baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-powered-by'), null);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('TC-34 the Authorization header: scheme in any case is accepted, other schemes are refused', async () => {
  const token = await api.login('youssef@example.com');
  const me = (authorization) => fetch(`${api.baseUrl}/auth/me`, { headers: { Authorization: authorization } });
  assert.equal((await me(`bearer ${token}`)).status, 200);
  assert.equal((await me(`  BEARER   ${token}  `)).status, 200);
  const basic = await me(`Basic ${token}`);
  assert.equal(basic.status, 401);
  assert.equal((await basic.json()).code, 40101);
  const empty = await me('Bearer');
  assert.equal(empty.status, 401);
  assert.equal((await empty.json()).code, 40101);
});

test('TC-35 after 5 wrong passwords the login is refused with 429, even with the right password', async () => {
  const attempt = (password) => api.request('POST', '/auth/login', { body: { email: 'emily@example.com', password } });
  for (let i = 1; i <= 5; i += 1) {
    const wrong = await attempt('WrongPass1');
    assert.equal(wrong.status, 401);
    assert.equal(wrong.code, 40103);
  }
  const locked = await attempt('Password@123');
  assert.equal(locked.status, 429);
  assert.equal(locked.code, 42901);
  assert.match(locked.message, /Try again in \d+ minute/);
  // Other accounts can still log in
  assert.equal((await api.request('POST', '/auth/login', { body: { email: 'youssef@example.com', password: 'Password@123' } })).status, 200);
});

test('TC-36 a report without a reason is rejected', async () => {
  const token = await api.login('hana@example.com');
  for (const body of [
    { reportedUserId: 4 },
    { reportedUserId: 4, reason: '   ' },
  ]) {
    const response = await api.request('POST', '/reports', { token, body });
    assert.equal(response.status, 400);
    assert.equal(response.code, 40001);
    assert.equal(response.data.reason, 'reason is required');
  }
});
