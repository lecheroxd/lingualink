/**
 * Business rules for the native and learning languages of a user.
 */
const userLanguageMapper = require('../mappers/userLanguage.mapper');
const languageMapper = require('../mappers/language.mapper');
const { toUserLanguage, splitByType } = require('../models/userLanguage.model');
const { badRequest, notFound, conflict } = require('../utils/httpError');
const { CEFR_LEVELS, NATIVE_LEVEL } = require('../utils/constants');

function getUserLanguages(userId) {
  return userLanguageMapper.findByUser(userId).map(toUserLanguage);
}

/** Validates the type/level pair: native -> NATIVE, learning -> a CEFR level. */
function resolveLevel(type, level) {
  if (type === 'native') return NATIVE_LEVEL;
  if (!CEFR_LEVELS.includes(level)) {
    throw badRequest(`level must be one of: ${CEFR_LEVELS.join(', ')} for a learning language`);
  }
  return level;
}

/** A profile must keep at least one native and one learning language. */
function assertMinimumLanguages(languages) {
  const { native, learning } = splitByType(languages);
  if (native.length === 0 || learning.length === 0) {
    throw badRequest('Your profile must keep at least one native language and one learning language');
  }
}

function findOwn(userId, id) {
  const row = userLanguageMapper.findOwn(id, userId);
  if (!row) throw notFound('Language entry not found in your profile');
  return row;
}

function addLanguage(userId, { languageId, type, level }) {
  if (!languageMapper.exists(languageId)) throw notFound('Language not found');
  const resolvedLevel = resolveLevel(type, level);
  if (userLanguageMapper.findByUserAndLanguage(userId, languageId)) {
    throw conflict('This language is already in your profile');
  }
  const id = userLanguageMapper.insert(userId, languageId, type, resolvedLevel);
  return getUserLanguages(userId).find((language) => language.id === id);
}

function updateLanguage(userId, id, changes) {
  const existing = findOwn(userId, id);
  // Fields that are not sent keep their current value
  const type = changes.type || existing.type;
  // The old level is reused only when the type stays the same. When the type
  // changes, the old level makes no sense any more (NATIVE for a learning
  // language), so a learning language must then receive a new CEFR level.
  // Examples: { level: 'B2' } on a learning row -> B2
  //           { type: 'native' } -> NATIVE
  //           { type: 'learning' } on a native row without a level -> 400
  const level = resolveLevel(type, changes.level || (type === existing.type ? existing.level : undefined));

  // Check the minimum-language rule on the profile as it would look after the change
  const afterChange = getUserLanguages(userId).map((language) => (language.id === id ? { ...language, type } : language));
  assertMinimumLanguages(afterChange);

  userLanguageMapper.update(id, type, level);
  return getUserLanguages(userId).find((language) => language.id === id);
}

function removeLanguage(userId, id) {
  findOwn(userId, id);
  assertMinimumLanguages(getUserLanguages(userId).filter((language) => language.id !== id));
  userLanguageMapper.deleteById(id);
}

module.exports = { getUserLanguages, addLanguage, updateLanguage, removeLanguage };
