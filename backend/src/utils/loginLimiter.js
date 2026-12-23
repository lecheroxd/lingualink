/**
 * Protection against password guessing (brute force).
 * After MAX_FAILURES wrong passwords for one email within WINDOW_MS, further
 * login attempts for that email are refused until the window has passed.
 * A successful login clears the counter.
 *
 * The counters live in memory: they are reset when the server restarts, which
 * is acceptable for this single-server project (a shared store such as Redis
 * would be needed with several servers).
 */
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

function createLoginLimiter({ maxFailures = MAX_FAILURES, windowMs = WINDOW_MS, now = Date.now } = {}) {
  const failures = new Map(); // email -> { count, firstAt }

  /** The entry of this email, or undefined when there is none or its window is over. */
  function current(email) {
    const entry = failures.get(email);
    if (entry && now() - entry.firstAt >= windowMs) {
      failures.delete(email);
      return undefined;
    }
    return entry;
  }

  return {
    /** Minutes to wait (at least 1) when the email is locked, otherwise 0. */
    lockedMinutes(email) {
      const entry = current(email);
      if (!entry || entry.count < maxFailures) return 0;
      return Math.max(1, Math.ceil((entry.firstAt + windowMs - now()) / 60000));
    },
    recordFailure(email) {
      const entry = current(email);
      if (entry) entry.count += 1;
      else failures.set(email, { count: 1, firstAt: now() });
    },
    reset(email) {
      failures.delete(email);
    },
  };
}

module.exports = { createLoginLimiter, loginLimiter: createLoginLimiter(), MAX_FAILURES, WINDOW_MS };
