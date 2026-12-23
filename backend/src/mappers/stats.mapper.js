/**
 * Read-only counters for the administrator dashboard.
 */
const { getDb } = require('../db');

function platformTotals() {
  const db = getDb();
  const count = (sql) => db.prepare(sql).get().total;
  return {
    users: count("SELECT COUNT(*) AS total FROM users WHERE role = 'user'"),
    activeUsers: count("SELECT COUNT(*) AS total FROM users WHERE role = 'user' AND status = 'active'"),
    blockedUsers: count("SELECT COUNT(*) AS total FROM users WHERE status = 'blocked'"),
    acceptedConnections: count("SELECT COUNT(*) AS total FROM connections WHERE status = 'accepted'"),
    pendingConnections: count("SELECT COUNT(*) AS total FROM connections WHERE status = 'pending'"),
    messages: count('SELECT COUNT(*) AS total FROM messages'),
    openReports: count("SELECT COUNT(*) AS total FROM reports WHERE status = 'open'"),
    languages: count('SELECT COUNT(*) AS total FROM languages'),
  };
}

/**
 * Public, anonymous counters for the homepage. Only active learners are counted
 * and no personal data is returned.
 */
function publicTotals() {
  const db = getDb();
  const count = (sql) => db.prepare(sql).get().total;
  return {
    learners: count("SELECT COUNT(*) AS total FROM users WHERE role = 'user' AND status = 'active'"),
    countries: count(
      "SELECT COUNT(DISTINCT LOWER(TRIM(country))) AS total FROM users WHERE role = 'user' AND status = 'active' AND country IS NOT NULL AND TRIM(country) <> ''"),
    languages: count('SELECT COUNT(*) AS total FROM languages'),
    partnerships: count("SELECT COUNT(*) AS total FROM connections WHERE status = 'accepted'"),
    messages: count('SELECT COUNT(*) AS total FROM messages'),
  };
}

/** Languages ordered by the number of active learners who speak or learn them. */
function popularLanguages(limit) {
  return getDb()
    .prepare(`
      SELECT l.id, l.code, l.name,
             SUM(CASE WHEN ul.type = 'native' THEN 1 ELSE 0 END) AS nativeSpeakers,
             SUM(CASE WHEN ul.type = 'learning' THEN 1 ELSE 0 END) AS learners
        FROM languages l
        JOIN user_languages ul ON ul.language_id = l.id
        JOIN users u ON u.id = ul.user_id AND u.role = 'user' AND u.status = 'active'
       GROUP BY l.id
       ORDER BY COUNT(*) DESC, l.name
       LIMIT ?`)
    .all(limit);
}

module.exports = { platformTotals, publicTotals, popularLanguages };
