const { test } = require('node:test');
const assert = require('node:assert/strict');
const { signToken, verifyToken } = require('../../src/utils/token');
const { parsePagination } = require('../../src/utils/pagination');

test('UT-10 a signed JWT can be verified and contains id, role and token version', () => {
  const token = signToken({ id: 7, role: 'user', token_version: 3 });
  const payload = verifyToken(token);
  assert.equal(payload.sub, 7);
  assert.equal(payload.role, 'user');
  assert.equal(payload.tv, 3);
});

test('UT-11 a modified JWT is rejected', () => {
  const token = signToken({ id: 7, role: 'user', token_version: 0 });
  const [header, , signature] = token.split('.');
  const forgedPayload = Buffer.from(JSON.stringify({ sub: 1, role: 'admin', tv: 0 })).toString('base64url');
  assert.equal(verifyToken(`${header}.${forgedPayload}.${signature}`), null);
});

test('UT-12 parsePagination applies defaults and limits', () => {
  assert.deepEqual(parsePagination({}), { page: 1, pageSize: 10, offset: 0 });
  assert.deepEqual(parsePagination({ page: '3', pageSize: '500' }), { page: 3, pageSize: 50, offset: 100 });
});

test('UT-19 parsePagination boundaries: pageSize 0 / 1 / 50 / 51 and invalid page numbers', () => {
  assert.equal(parsePagination({ pageSize: '0' }).pageSize, 10); // invalid -> default
  assert.equal(parsePagination({ pageSize: '1' }).pageSize, 1); // minimum
  assert.equal(parsePagination({ pageSize: '50' }).pageSize, 50); // maximum
  assert.equal(parsePagination({ pageSize: '51' }).pageSize, 50); // capped
  assert.equal(parsePagination({ page: '-2' }).page, 1);
  assert.equal(parsePagination({ page: 'abc' }).page, 1);
});
