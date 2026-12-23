/**
 * Controller for /api/public (homepage data, no authentication).
 */
const publicService = require('../services/public.service');
const { ok } = require('../utils/response');

// GET /api/public/stats
function stats(req, res) {
  ok(res, publicService.getPublicStats());
}

module.exports = { stats };
