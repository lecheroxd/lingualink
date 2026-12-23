/**
 * Data access for the user_languages table (the languages of each user).
 */
const { getDb } = require('../db');

function findByUser(userId) {
  return getDb()
    .prepare(
      `SELECT ul.id, ul.language_id, ul.type, ul.level, l.code, l.name
         FROM user_languages ul
         JOIN languages l ON l.id = ul.language_id
        WHERE ul.user_id = ?
        ORDER BY ul.type DESC, l.name`
    )
    .all(userId);
}

function findOwn(id, userId) {
  return getDb().prepare('SELECT * FROM user_languages WHERE id = ? AND user_id = ?').get(id, userId);
}

function findByUserAndLanguage(userId, languageId) {
  return getDb().prepare('SELECT id FROM user_languages WHERE user_id = ? AND language_id = ?').get(userId, languageId);
}

function insert(userId, languageId, type, level) {
  const result = getDb()
    .prepare('INSERT INTO user_languages (user_id, language_id, type, level) VALUES (?, ?, ?, ?)')
    .run(userId, languageId, type, level);
  return Number(result.lastInsertRowid);
}

function update(id, type, level) {
  getDb().prepare('UPDATE user_languages SET type = ?, level = ? WHERE id = ?').run(type, level, id);
}

function deleteById(id) {
  getDb().prepare('DELETE FROM user_languages WHERE id = ?').run(id);
}

module.exports = { findByUser, findOwn, findByUserAndLanguage, insert, update, deleteById };
