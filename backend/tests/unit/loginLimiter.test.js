const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createLoginLimiter } = require('../../src/utils/loginLimiter');

test('UT-26 the login limiter locks after 5 failures, unlocks after 15 minutes and resets on success', () => {
  let clock = 0;
  const limiter = createLoginLimiter({ maxFailures: 5, windowMs: 15 * 60000, now: () => clock });

  for (let attempt = 1; attempt <= 4; attempt += 1) limiter.recordFailure('a@example.com');
  assert.equal(limiter.lockedMinutes('a@example.com'), 0); // 4 failures: still allowed (boundary)
  limiter.recordFailure('a@example.com');
  assert.equal(limiter.lockedMinutes('a@example.com'), 15); // 5th failure: locked
  assert.equal(limiter.lockedMinutes('b@example.com'), 0); // other emails are not affected

  clock = 14 * 60000 + 1;
  assert.equal(limiter.lockedMinutes('a@example.com'), 1); // still locked, at least 1 minute
  clock = 15 * 60000;
  assert.equal(limiter.lockedMinutes('a@example.com'), 0); // window over: unlocked

  limiter.recordFailure('c@example.com');
  limiter.reset('c@example.com'); // a successful login clears the counter
  for (let attempt = 1; attempt <= 4; attempt += 1) limiter.recordFailure('c@example.com');
  assert.equal(limiter.lockedMinutes('c@example.com'), 0);
});
