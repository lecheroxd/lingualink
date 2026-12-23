/**
 * Language exchange matching rules (pure functions, no database access).
 *
 * A candidate is compatible with the current user when at least one is true:
 *   - the candidate is a native speaker of a language the user is learning
 *     ("can teach you"), worth 50 points;
 *   - the candidate is learning a language the user speaks natively
 *     ("wants to learn your language"), worth 40 points.
 * When both are true the exchange is mutual and earns 10 bonus points (max 100).
 */
const SCORE_CAN_TEACH = 50;
const SCORE_WANTS_YOURS = 40;
const SCORE_MUTUAL_BONUS = 10;

function languageIds(languages) {
  return new Set(languages.map((language) => language.languageId));
}

/**
 * @param {{native: Array, learning: Array}} me        languages of the current user
 * @param {{native: Array, learning: Array}} candidate languages of the other user
 * @returns {{score: number, matchType: string|null, canTeachYou: string[], wantsYourLanguage: string[]}}
 */
function computeMatch(me, candidate) {
  const myLearning = languageIds(me.learning);
  const myNative = languageIds(me.native);

  const canTeachYou = candidate.native
    .filter((language) => myLearning.has(language.languageId))
    .map((language) => language.name);
  const wantsYourLanguage = candidate.learning
    .filter((language) => myNative.has(language.languageId))
    .map((language) => language.name);

  const teaches = canTeachYou.length > 0;
  const learns = wantsYourLanguage.length > 0;

  let score = 0;
  if (teaches) score += SCORE_CAN_TEACH;
  if (learns) score += SCORE_WANTS_YOURS;
  if (teaches && learns) score += SCORE_MUTUAL_BONUS;

  let matchType = null;
  if (teaches && learns) matchType = 'mutual';
  else if (teaches) matchType = 'can_teach_you';
  else if (learns) matchType = 'wants_your_language';

  return { score, matchType, canTeachYou, wantsYourLanguage };
}

/** Sorts matches by score (highest first), then by most recent account. */
function sortMatches(matches) {
  return [...matches].sort(
    (a, b) => b.match.score - a.match.score || String(b.createdAt).localeCompare(String(a.createdAt))
  );
}

module.exports = { computeMatch, sortMatches, SCORE_CAN_TEACH, SCORE_WANTS_YOURS, SCORE_MUTUAL_BONUS };
