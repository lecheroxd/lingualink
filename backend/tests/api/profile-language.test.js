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

test('TC-59 changing a language type keeps the minimum-language rule and needs a level', async () => {
  // Emily has only one learning language (Arabic): it cannot become native
  const emily = await api.login('emily@example.com');
  const emilyLanguages = (await api.request('GET', '/users/me/languages', { token: emily })).data.languages;
  const arabic = emilyLanguages.find((language) => language.type === 'learning');
  const refused = await api.request('PUT', `/users/me/languages/${arabic.id}`, { token: emily, body: { type: 'native' } });
  assert.equal(refused.status, 400);

  // Lucas learns Spanish and Chinese, so Chinese can become native (level NATIVE)
  const lucas = await api.login('lucas@example.com');
  const lucasLanguages = (await api.request('GET', '/users/me/languages', { token: lucas })).data.languages;
  const chinese = lucasLanguages.find((language) => language.code === 'zh');
  const toNative = await api.request('PUT', `/users/me/languages/${chinese.id}`, { token: lucas, body: { type: 'native' } });
  assert.equal(toNative.status, 200);
  assert.equal(toNative.data.language.level, 'NATIVE');

  // Back to learning: the old level NATIVE is not valid, so a CEFR level is required
  const noLevel = await api.request('PUT', `/users/me/languages/${chinese.id}`, { token: lucas, body: { type: 'learning' } });
  assert.equal(noLevel.status, 400);
  const withLevel = await api.request('PUT', `/users/me/languages/${chinese.id}`, { token: lucas, body: { type: 'learning', level: 'A2' } });
  assert.equal(withLevel.status, 200);
  assert.equal(withLevel.data.language.level, 'A2');
});

test("TC-60 a user cannot change or delete another user's language entry", async () => {
  const hana = await api.login('hana@example.com');
  const hanaLanguages = (await api.request('GET', '/users/me/languages', { token: hana })).data.languages;
  const entry = hanaLanguages.find((language) => language.type === 'learning');

  const kenji = await api.login('kenji@example.com');
  const update = await api.request('PUT', `/users/me/languages/${entry.id}`, { token: kenji, body: { level: 'C2' } });
  assert.equal(update.status, 404); // 404, not 403: the entry is not revealed to other users
  assert.equal((await api.request('DELETE', `/users/me/languages/${entry.id}`, { token: kenji })).status, 404);

  // Hana's entry is unchanged
  const hanaAfter = (await api.request('GET', '/users/me/languages', { token: hana })).data.languages;
  assert.deepEqual(hanaAfter.find((language) => language.id === entry.id), entry);
});

test('TC-61 public profiles hide e-mails, blocked users and administrators', async () => {
  const youssef = await api.login('youssef@example.com');
  const view = (id, token = youssef) => api.request('GET', `/users/${id}`, { token });

  const emily = await view(3);
  assert.equal(emily.status, 200);
  assert.equal(emily.data.user.displayName, 'Emily Carter');
  assert.equal(emily.data.user.email, undefined); // e-mail stays private
  assert.ok(emily.data.match);

  assert.equal((await view(12)).status, 404); // Daniel is blocked
  assert.equal((await view(1)).status, 404); // the administrator
  assert.equal((await view(999)).status, 404);
  assert.equal((await view(2)).data.user.email, 'youssef@example.com'); // own profile

  // An administrator can see every profile, including blocked users and e-mails
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const daniel = await view(12, admin);
  assert.equal(daniel.status, 200);
  assert.equal(daniel.data.user.email, 'daniel@example.com');
});

test('TC-62 the language catalogue refuses invalid codes and duplicates in any case', async () => {
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const create = (body) => api.request('POST', '/languages', { token: admin, body });

  assert.equal((await create({ code: 'EN', name: 'Something' })).status, 400); // must be lower case
  assert.equal((await create({ code: 'e', name: 'Something' })).status, 400); // too short
  assert.equal((await create({ code: 'pt-', name: 'Something' })).status, 400);
  assert.equal((await create({ code: 'xx', name: 'english' })).status, 409); // "English" exists

  const swedish = await create({ code: 'sv', name: 'Swedish' });
  assert.equal(swedish.status, 201);
  const id = swedish.data.language.id;
  // Renaming to a code or name used by another language is refused
  assert.equal((await api.request('PUT', `/languages/${id}`, { token: admin, body: { code: 'fr' } })).status, 409);
  assert.equal((await api.request('PUT', `/languages/${id}`, { token: admin, body: { name: 'FRENCH' } })).status, 409);
  // Saving a language with its own unchanged name is not a duplicate
  assert.equal((await api.request('PUT', `/languages/${id}`, { token: admin, body: { name: 'Swedish' } })).status, 200);
  assert.equal((await api.request('PUT', '/languages/999', { token: admin, body: { name: 'Nothing' } })).status, 404);
});

test('TC-63 deleting your own account needs the right password and is not allowed for administrators', async () => {
  const anna = await api.login('anna@example.com');
  assert.equal((await api.request('DELETE', '/users/me', { token: anna, body: {} })).status, 400); // no password

  const wrong = await api.request('DELETE', '/users/me', { token: anna, body: { password: 'Wrong1234' } });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.code, 40103);
  // The account still exists
  assert.equal((await api.request('GET', '/auth/me', { token: anna })).status, 200);

  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const adminDelete = await api.request('DELETE', '/users/me', { token: admin, body: { password: 'Admin@123' } });
  assert.equal(adminDelete.status, 403);
  assert.equal((await api.request('GET', '/auth/me', { token: admin })).status, 200);
});

test('TC-64 empty profile updates are refused and an empty bio clears the bio', async () => {
  const token = await api.login('sofia@example.com');
  const update = (body) => api.request('PUT', '/users/me', { token, body });

  const nothing = await update({});
  assert.equal(nothing.status, 400);
  assert.equal(nothing.code, 40001);
  assert.equal((await update({ unknownField: 'x' })).status, 400); // unknown fields are ignored, so this update is empty too

  // The display name is required: blank (after trimming) is refused
  assert.equal((await update({ displayName: '   ' })).status, 400);

  const cleared = await update({ bio: '' });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.data.user.bio, null);
  assert.equal(cleared.data.user.displayName, 'Sofia Martinez'); // other fields unchanged
});

test('TC-65 language names need a letter and search keywords are limited to 50 characters', async () => {
  const admin = await api.login('admin@lingualink.com', 'Admin@123');
  const digits = await api.request('POST', '/languages', { token: admin, body: { code: 'xx', name: '123' } });
  assert.equal(digits.status, 400);
  assert.ok(digits.data.name);
  const greek = await api.request('POST', '/languages', { token: admin, body: { code: 'el', name: 'Ελληνικά' } });
  assert.equal(greek.status, 201); // letters of any alphabet are accepted

  assert.equal((await api.request('GET', `/languages?q=${'a'.repeat(50)}`)).status, 200);
  const tooLong = await api.request('GET', `/languages?q=${'a'.repeat(51)}`);
  assert.equal(tooLong.status, 400);
  assert.equal(tooLong.code, 40001);
  assert.ok(tooLong.data.q);
});
