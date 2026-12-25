/**
 * Data access for the languages table (the catalogue managed by administrators).
 */
const { getDb } = require('../db');

// Every language with usageCount = how many user profiles list it (native or
// learning). The correlated subquery runs once per language and is fast thanks
// to the index ix_user_languages_language. The service uses usageCount to refuse
// deleting a language that is still in use.
const SELECT_WITH_USAGE = `
  SELECT l.id, l.code, l.name,
         (SELECT COUNT(*) FROM user_languages ul WHERE ul.language_id = l.id) AS usageCount
    FROM languages l`;

/** All languages sorted by name; keyword (optional) matches part of the name or the code. */
function list(keyword) {
  const db = getDb();
  if (keyword) {
    return db
      .prepare(`${SELECT_WITH_USAGE} WHERE l.name LIKE ? OR l.code LIKE ? ORDER BY l.name`)
      .all(`%${keyword}%`, `%${keyword}%`);
  }
  return db.prepare(`${SELECT_WITH_USAGE} ORDER BY l.name`).all();
}

function findById(id) {
  return getDb().prepare(`${SELECT_WITH_USAGE} WHERE l.id = ?`).get(id);
}

/** Cheaper than findById when only existence matters (no usage count). */
function exists(id) {
  return Boolean(getDb().prepare('SELECT id FROM languages WHERE id = ?').get(id));
}

/**
 * Another language (id <> ignoreId) with the same code or name, ignoring case.
 * ignoreId is the language being edited, so it does not count as its own duplicate;
 * 0 (no real id) is used when creating. "?? ''" avoids comparing with NULL.
 */
function findDuplicate(code, name, ignoreId = 0) {
  return getDb()
    .prepare('SELECT id FROM languages WHERE (LOWER(code) = LOWER(?) OR LOWER(name) = LOWER(?)) AND id <> ?')
    .get(code ?? '', name ?? '', ignoreId);
}

function insert(code, name) {
  return Number(getDb().prepare('INSERT INTO languages (code, name) VALUES (?, ?)').run(code, name).lastInsertRowid);
}

function update(id, code, name) {
  getDb().prepare('UPDATE languages SET code = ?, name = ? WHERE id = ?').run(code, name, id);
}

function deleteById(id) {
  getDb().prepare('DELETE FROM languages WHERE id = ?').run(id);
}

/**
 * How many users speak / learn each language (admin bar chart).
 * SUM(CASE ...) counts native and learning rows separately in one pass.
 * LEFT JOIN keeps unused languages, then HAVING removes them, because a
 * language with 0 users would only add an empty bar to the chart.
 */
function popularity(limit = 8) {
  return getDb()
    .prepare(`SELECT l.name,
                     SUM(CASE WHEN ul.type = 'native'   THEN 1 ELSE 0 END) AS native,
                     SUM(CASE WHEN ul.type = 'learning' THEN 1 ELSE 0 END) AS learning
                FROM languages l
                LEFT JOIN user_languages ul ON ul.language_id = l.id
               GROUP BY l.id
              HAVING native + learning > 0
               ORDER BY native + learning DESC, l.name
               LIMIT ?`)
    .all(limit);
}

module.exports = { list, findById, exists, findDuplicate, insert, update, deleteById, popularity };
