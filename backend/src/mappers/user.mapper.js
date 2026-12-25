/**
 * Data access for the users table. Only this file contains SQL about users.
 */
const { getDb } = require('../db');

// API field name -> column name, for partial updates.
// Only these names can ever reach the SQL text in updateFields(): the values
// themselves are always passed as "?" parameters, so a request cannot inject SQL.
const COLUMNS = { displayName: 'display_name', country: 'country', bio: 'bio', role: 'role', status: 'status' };

/** The full row (including password_hash) or undefined. Never send it to the client as is. */
function findById(id) {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id);
}

/** Used by login and registration (e-mails are stored in lower case by the auth service). */
function findByEmail(email) {
  return getDb().prepare('SELECT * FROM users WHERE email = ?').get(email);
}

/** The columns the authentication middleware needs on every request. */
function findAuthById(id) {
  return getDb()
    .prepare('SELECT id, email, display_name, role, status, token_version FROM users WHERE id = ?')
    .get(id);
}

function findPasswordHash(id) {
  const row = getDb().prepare('SELECT password_hash FROM users WHERE id = ?').get(id);
  return row ? row.password_hash : null;
}

/** Creates a regular active user (role and status use the column defaults). Returns the new id. */
function insert({ email, passwordHash, displayName, country }) {
  const result = getDb()
    .prepare('INSERT INTO users (email, password_hash, display_name, country) VALUES (?, ?, ?, ?)')
    .run(email, passwordHash, displayName, country ?? null);
  return Number(result.lastInsertRowid);
}

/** Updates the given fields, e.g. { displayName: 'Ana', bio: null }. */
function updateFields(id, fields) {
  const names = Object.keys(fields);
  if (names.length === 0) return;
  const setClause = names.map((name) => `${COLUMNS[name]} = ?`).join(', ');
  getDb()
    .prepare(`UPDATE users SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .run(...names.map((name) => fields[name]), id);
}

function updatePassword(id, passwordHash) {
  getDb().prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(passwordHash, id);
}

/** Makes every token issued so far invalid (logout, role change). */
function incrementTokenVersion(id) {
  getDb().prepare('UPDATE users SET token_version = token_version + 1 WHERE id = ?').run(id);
}

/** ON DELETE CASCADE also removes languages, connections, messages and reports. */
function deleteById(id) {
  getDb().prepare('DELETE FROM users WHERE id = ?').run(id);
}

/**
 * Builds the WHERE clause of the admin search from the filters that were given.
 * Named parameters (@q, @role, @status) keep the user input out of the SQL text.
 * q matches part of the display name or the e-mail: "you" finds "Youssef".
 */
function buildSearchWhere({ q, role, status }) {
  const conditions = [];
  const params = {};
  if (q) {
    conditions.push('(display_name LIKE @q OR email LIKE @q)');
    params.q = `%${q}%`;
  }
  if (role) {
    conditions.push('role = @role');
    params.role = role;
  }
  if (status) {
    conditions.push('status = @status');
    params.status = status;
  }
  return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

/**
 * Paginated administrator search: returns { rows, total }.
 * total counts every matching user (for the pagination bar); rows is only one page.
 */
function search(filters, { limit, offset }) {
  const { where, params } = buildSearchWhere(filters);
  const db = getDb();
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM users ${where}`).get(params);
  const rows = db
    .prepare(`SELECT * FROM users ${where} ORDER BY id LIMIT @limit OFFSET @offset`)
    .all({ ...params, limit, offset });
  return { rows, total };
}

/**
 * Every active regular user except userId, one row per language (partner search).
 * LEFT JOIN keeps users without languages; the service groups the rows by user id.
 */
function findCandidateRows(userId) {
  return getDb()
    .prepare(
      `SELECT u.id, u.display_name, u.country, u.bio, u.created_at,
              ul.language_id, ul.type, ul.level, l.name AS language_name, l.code AS language_code
         FROM users u
         LEFT JOIN user_languages ul ON ul.user_id = u.id
         LEFT JOIN languages l ON l.id = ul.language_id
        WHERE u.id <> ? AND u.role = 'user' AND u.status = 'active'
        ORDER BY u.id`
    )
    .all(userId);
}

module.exports = {
  findById, findByEmail, findAuthById, findPasswordHash, insert, updateFields, updatePassword,
  incrementTokenVersion, deleteById, search, findCandidateRows,
};
