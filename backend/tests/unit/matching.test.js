const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  computeMatch, sortMatches, SCORE_CAN_TEACH, SCORE_WANTS_YOURS, SCORE_MUTUAL_BONUS,
} = require('../../src/utils/matching');

const arabic = { languageId: 2, name: 'Arabic' };
const english = { languageId: 1, name: 'English' };
const chinese = { languageId: 5, name: 'Chinese (Mandarin)' };
const spanish = { languageId: 4, name: 'Spanish' };

// Youssef: native Arabic, learning English
const youssef = { native: [arabic], learning: [english] };

test('UT-01 mutual exchange gets the maximum score of 100', () => {
  const emily = { native: [english], learning: [arabic] };
  const result = computeMatch(youssef, emily);
  assert.equal(result.score, 100);
  assert.equal(result.matchType, 'mutual');
  assert.deepEqual(result.canTeachYou, ['English']);
  assert.deepEqual(result.wantsYourLanguage, ['Arabic']);
});

test('UT-02 partner who only speaks my target language scores 50', () => {
  const john = { native: [english], learning: [spanish] };
  const result = computeMatch(youssef, john);
  assert.equal(result.score, 50);
  assert.equal(result.matchType, 'can_teach_you');
});

test('UT-03 partner who only learns my native language scores 40', () => {
  const anna = { native: [{ languageId: 6, name: 'German' }], learning: [english, arabic] };
  const result = computeMatch(youssef, anna);
  assert.equal(result.score, 40);
  assert.equal(result.matchType, 'wants_your_language');
});

test('UT-04 users without any language overlap are not compatible', () => {
  const liWeiLearningSpanish = { native: [chinese], learning: [spanish] };
  const result = computeMatch(youssef, liWeiLearningSpanish);
  assert.equal(result.score, 0);
  assert.equal(result.matchType, null);
});

test('UT-20 a user without any language gets no match in either direction', () => {
  const newUser = { native: [], learning: [] };
  const emily = { native: [english], learning: [arabic] };

  for (const result of [computeMatch(newUser, emily), computeMatch(emily, newUser)]) {
    assert.equal(result.score, 0);
    assert.equal(result.matchType, null);
    assert.deepEqual(result.canTeachYou, []);
    assert.deepEqual(result.wantsYourLanguage, []);
  }
});

test('UT-05 sortMatches orders by score, then by newest account', () => {
  const sorted = sortMatches([
    { id: 1, createdAt: '2026-01-01', match: { score: 40 } },
    { id: 2, createdAt: '2026-01-01', match: { score: 100 } },
    { id: 3, createdAt: '2026-03-01', match: { score: 40 } },
  ]);
  assert.deepEqual(sorted.map((item) => item.id), [2, 3, 1]);
});

test('UT-21 several shared languages are all listed but the score stays at 100', () => {
  const french = { languageId: 3, name: 'French' };
  const amina = { native: [arabic, french], learning: [english, spanish] };
  const carlos = { native: [english, spanish], learning: [arabic, french] };

  const result = computeMatch(amina, carlos);
  assert.equal(result.score, 100);
  assert.equal(result.matchType, 'mutual');
  assert.deepEqual(result.canTeachYou, ['English', 'Spanish']);
  assert.deepEqual(result.wantsYourLanguage, ['Arabic', 'French']);
});

test('UT-22 sortMatches returns a new array and keeps the original order unchanged', () => {
  const original = [
    { id: 1, createdAt: '2026-01-01', match: { score: 40 } },
    { id: 2, createdAt: '2026-01-01', match: { score: 100 } },
  ];
  const sorted = sortMatches(original);

  assert.notEqual(sorted, original);
  assert.deepEqual(original.map((item) => item.id), [1, 2]);
  assert.deepEqual(sorted.map((item) => item.id), [2, 1]);
  assert.deepEqual(sortMatches([]), []);
});

test('UT-23 the three score parts add up to 100 and teaching is worth more than learning', () => {
  // The interface says "100 = perfect two-way exchange", so the total must stay 100
  assert.equal(SCORE_CAN_TEACH + SCORE_WANTS_YOURS + SCORE_MUTUAL_BONUS, 100);
  assert.ok(SCORE_CAN_TEACH > SCORE_WANTS_YOURS);
});

test('UT-27 two learners of the same language are not a match when nobody can teach it', () => {
  // Both learn English, but neither speaks the other's native language or teaches English
  const omar = { native: [chinese], learning: [english] };
  const result = computeMatch(youssef, omar);
  assert.equal(result.score, 0);
  assert.equal(result.matchType, null);
});

test('UT-28 sortMatches keeps the original order when score and date are both equal', () => {
  // Array.prototype.sort is stable, so equal items stay in the order the database returned them
  const sameDay = '2026-02-01';
  const sorted = sortMatches([
    { id: 7, createdAt: sameDay, match: { score: 50 } },
    { id: 3, createdAt: sameDay, match: { score: 50 } },
    { id: 9, createdAt: sameDay, match: { score: 50 } },
  ]);
  assert.deepEqual(sorted.map((item) => item.id), [7, 3, 9]);
});
