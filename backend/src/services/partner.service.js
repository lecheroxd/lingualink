/**
 * Finds compatible language exchange partners and builds the user dashboard.
 */
const userMapper = require('../mappers/user.mapper');
const connectionMapper = require('../mappers/connection.mapper');
const messageMapper = require('../mappers/message.mapper');
const { getUserLanguages } = require('./userLanguage.service');
const { splitByType } = require('../models/userLanguage.model');
const { computeMatch, sortMatches } = require('../utils/matching');

/** How many suggested partners the dashboard shows. */
const DASHBOARD_SUGGESTIONS = 4;

/** Groups the candidate rows (one per language) into one object per user. */
function loadCandidates(userId) {
  const candidatesById = new Map();
  for (const row of userMapper.findCandidateRows(userId)) {
    if (!candidatesById.has(row.id)) {
      candidatesById.set(row.id, {
        id: row.id,
        displayName: row.display_name,
        country: row.country,
        bio: row.bio,
        createdAt: row.created_at,
        native: [],
        learning: [],
      });
    }
    if (row.language_id) {
      const language = { languageId: row.language_id, name: row.language_name, code: row.language_code, level: row.level };
      candidatesById.get(row.id)[row.type].push(language);
    }
  }
  return [...candidatesById.values()];
}

/** Returns a map: other user id -> { id, status, direction } for every connection of userId. */
function loadConnectionStates(userId) {
  const states = new Map();
  for (const row of connectionMapper.findAllForUser(userId)) {
    const otherId = row.requester_id === userId ? row.receiver_id : row.requester_id;
    states.set(otherId, {
      id: row.id,
      status: row.status,
      direction: row.requester_id === userId ? 'sent' : 'received',
    });
  }
  return states;
}

/**
 * @param {number} userId
 * @param {{languageId?: number, country?: string, keyword?: string, mutualOnly?: boolean}} filters
 * @returns {Array} compatible partners sorted by match score
 */
function findPartners(userId, filters = {}) {
  const me = splitByType(getUserLanguages(userId));
  const connectionStates = loadConnectionStates(userId);
  const keyword = filters.keyword ? filters.keyword.toLowerCase() : null;
  const country = filters.country ? filters.country.toLowerCase() : null;

  const results = [];
  for (const candidate of loadCandidates(userId)) {
    if (filters.languageId && !candidate.native.some((l) => l.languageId === filters.languageId)) continue;
    if (country && (candidate.country || '').toLowerCase() !== country) continue;
    if (keyword) {
      const text = `${candidate.displayName} ${candidate.bio || ''}`.toLowerCase();
      if (!text.includes(keyword)) continue;
    }

    const match = computeMatch(me, candidate);
    if (match.score === 0) continue;
    if (filters.mutualOnly && match.matchType !== 'mutual') continue;

    results.push({ ...candidate, match, connection: connectionStates.get(candidate.id) || null });
  }
  return sortMatches(results);
}

/**
 * One page of partner search results.
 * The whole list is scored and sorted first, then cut into pages, because the
 * score is calculated in JavaScript and not in SQL.
 * Example: page 2 with pageSize 9 has offset 9, so it returns items 10 to 18.
 *
 * @param {number} userId
 * @param {object} filters same filters as findPartners
 * @param {{page: number, pageSize: number, offset: number}} pagination from parsePagination
 * @returns {{items: Array, total: number, page: number, pageSize: number}}
 */
function searchPartners(userId, filters, { page, pageSize, offset }) {
  const partners = findPartners(userId, filters);
  return { items: partners.slice(offset, offset + pageSize), total: partners.length, page, pageSize };
}

/**
 * Summary numbers and the four best suggestions without an existing connection.
 * Users who already have a connection with me (pending, accepted or declined)
 * are skipped, so the dashboard only suggests people I have not contacted yet.
 *
 * @param {number} userId
 * @returns {{stats: {partners: number, pendingReceived: number, pendingSent: number, unreadMessages: number}, suggestions: Array}}
 */
function getDashboard(userId) {
  const stats = { ...connectionMapper.countForDashboard(userId), unreadMessages: messageMapper.countUnreadForUser(userId) };
  const suggestions = findPartners(userId).filter((partner) => !partner.connection).slice(0, DASHBOARD_SUGGESTIONS);
  return { stats, suggestions };
}

module.exports = { findPartners, searchPartners, getDashboard, loadConnectionStates };
