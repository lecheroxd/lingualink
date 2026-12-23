/**
 * Reads ?page= and ?pageSize= from the query string with safe defaults.
 */
function parsePagination(query, defaultPageSize = 10, maxPageSize = 50) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const requestedSize = Number.parseInt(query.pageSize, 10) || defaultPageSize;
  const pageSize = Math.min(Math.max(1, requestedSize), maxPageSize);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

module.exports = { parsePagination };
