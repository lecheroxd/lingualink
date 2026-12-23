/**
 * Routes of /api/partners and /api/dashboard.
 * authenticate is applied per route: this router is mounted on /api, so a router-wide
 * middleware would also run for unknown /api paths and hide their 404 responses (BUG-01).
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/partner.controller');

const router = express.Router();

router.get('/partners', authenticate, asyncHandler(controller.search));
router.get('/dashboard', authenticate, asyncHandler(controller.dashboard));

module.exports = router;
