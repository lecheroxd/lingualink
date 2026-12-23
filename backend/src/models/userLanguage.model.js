/**
 * UserLanguage entity (table user_languages joined with languages):
 * a native or learning language of one user.
 */
function toUserLanguage(row) {
  return {
    id: row.id,
    languageId: row.language_id,
    code: row.code,
    name: row.name,
    type: row.type,
    level: row.level,
  };
}

/** Splits a list of user languages into { native, learning }. */
function splitByType(languages) {
  return {
    native: languages.filter((language) => language.type === 'native'),
    learning: languages.filter((language) => language.type === 'learning'),
  };
}

module.exports = { toUserLanguage, splitByType };
