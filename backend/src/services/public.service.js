/**
 * Public homepage data (no login needed): anonymous platform counters and
 * the most used languages.
 */
const statsMapper = require('../mappers/stats.mapper');

const POPULAR_LANGUAGE_LIMIT = 6;

function getPublicStats() {
  return {
    totals: statsMapper.publicTotals(),
    popularLanguages: statsMapper.popularLanguages(POPULAR_LANGUAGE_LIMIT),
  };
}

module.exports = { getPublicStats, POPULAR_LANGUAGE_LIMIT };
