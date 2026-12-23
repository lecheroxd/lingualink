/**
 * Language catalogue: anyone can read it, administrators manage it.
 */
const languageMapper = require('../mappers/language.mapper');
const { notFound, conflict } = require('../utils/httpError');

function findLanguage(id) {
  const language = languageMapper.findById(id);
  if (!language) throw notFound('Language not found');
  return language;
}

function assertUnique(code, name, ignoreId = 0) {
  if (languageMapper.findDuplicate(code, name, ignoreId)) {
    throw conflict('A language with this code or name already exists');
  }
}

function listLanguages(keyword) {
  return languageMapper.list(keyword);
}

function createLanguage({ code, name }) {
  assertUnique(code, name);
  return findLanguage(languageMapper.insert(code, name));
}

function updateLanguage(id, changes) {
  const existing = findLanguage(id);
  const code = changes.code || existing.code;
  const name = changes.name || existing.name;
  assertUnique(code, name, id);
  languageMapper.update(id, code, name);
  return findLanguage(id);
}

/** Refused while user profiles still reference the language. */
function deleteLanguage(id) {
  const language = findLanguage(id);
  if (language.usageCount > 0) {
    throw conflict(`Cannot delete ${language.name}: it is used by ${language.usageCount} user profile(s)`);
  }
  languageMapper.deleteById(id);
}

module.exports = { listLanguages, createLanguage, updateLanguage, deleteLanguage };
