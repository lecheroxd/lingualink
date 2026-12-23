const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validate, parseId } = require('../../src/utils/validate');
const { HttpError } = require('../../src/utils/httpError');
const { EMAIL_PATTERN, PASSWORD_PATTERN } = require('../../src/utils/constants');

const rules = {
  email: { required: true, type: 'string', pattern: EMAIL_PATTERN },
  level: { type: 'string', oneOf: ['A1', 'B1'] },
};

test('UT-06 validate trims strings and keeps only declared fields', () => {
  const result = validate({ email: '  amina@example.com ', role: 'admin' }, rules);
  assert.deepEqual(result, { email: 'amina@example.com' });
});

test('UT-07 validate reports every invalid field with a 400 error', () => {
  assert.throws(
    () => validate({ level: 'Z9' }, rules),
    (error) => error instanceof HttpError && error.status === 400
      && Boolean(error.details.email) && Boolean(error.details.level)
  );
});

test('UT-08 password rule requires 8+ characters with a letter and a digit', () => {
  assert.equal(PASSWORD_PATTERN.test('Password1'), true);
  assert.equal(PASSWORD_PATTERN.test('short1'), false);
  assert.equal(PASSWORD_PATTERN.test('onlyletters'), false);
});

test('UT-09 parseId accepts positive integers and rejects anything else', () => {
  assert.equal(parseId('42'), 42);
  for (const bad of ['0', '-3', 'abc', '1.5']) {
    assert.throws(() => parseId(bad), (error) => error.status === 400);
  }
});

test('UT-16 string length boundaries: min-1 / min / max / max+1', () => {
  const nameRule = { name: { required: true, type: 'string', minLength: 2, maxLength: 50 } };
  const fails = (value) => assert.throws(() => validate({ name: value }, nameRule), (error) => error.status === 400);
  fails('a'); // min - 1
  assert.equal(validate({ name: 'ab' }, nameRule).name, 'ab'); // min
  assert.equal(validate({ name: 'a'.repeat(50) }, nameRule).name.length, 50); // max
  fails('a'.repeat(51)); // max + 1
  fails('   '); // blank after trimming = missing
});

test('UT-17 integer equivalence classes: valid, below minimum, decimal, text', () => {
  const rule = { languageId: { required: true, type: 'integer', min: 1 } };
  assert.equal(validate({ languageId: 1 }, rule).languageId, 1); // boundary min
  for (const bad of [0, -1, 1.5, '1', true]) {
    assert.throws(() => validate({ languageId: bad }, rule), (error) => error.details.languageId !== undefined);
  }
});

test('UT-18 password pattern boundaries: 7 / 8 / 64 / 65 characters', () => {
  const ofLength = (length) => `A1${'x'.repeat(length - 2)}`;
  assert.equal(PASSWORD_PATTERN.test(ofLength(7)), false);
  assert.equal(PASSWORD_PATTERN.test(ofLength(8)), true);
  assert.equal(PASSWORD_PATTERN.test(ofLength(64)), true);
  assert.equal(PASSWORD_PATTERN.test(ofLength(65)), false);
  assert.equal(PASSWORD_PATTERN.test('12345678'), false); // no letter
});
