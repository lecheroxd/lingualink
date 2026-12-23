/**
 * Controller for /api/partners (search) and /api/dashboard.
 */
const partnerService = require('../services/partner.service');
const { parsePagination } = require('../utils/pagination');
const { ok } = require('../utils/response');

/** Results per page when ?pageSize= is missing: 9 fills a 3 x 3 grid on the Discover page. */
const DEFAULT_PAGE_SIZE = 9;

// GET /api/partners?languageId=&country=&q=&mutualOnly=&page=&pageSize=
function search(req, res) {
  const filters = {
    languageId: Number.parseInt(req.query.languageId, 10) || undefined,
    country: typeof req.query.country === 'string' ? req.query.country.trim() : undefined,
    keyword: typeof req.query.q === 'string' ? req.query.q.trim() : undefined,
    mutualOnly: req.query.mutualOnly === 'true',
  };
  ok(res, partnerService.searchPartners(req.user.id, filters, parsePagination(req.query, DEFAULT_PAGE_SIZE)));
}

// GET /api/dashboard
function dashboard(req, res) {
  ok(res, partnerService.getDashboard(req.user.id));
}

module.exports = { search, dashboard };
