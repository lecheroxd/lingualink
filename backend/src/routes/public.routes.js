/**
 * Routes of /api/public. Read-only and anonymous: used by the homepage.
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/public.controller');

const router = express.Router();

router.get('/stats', asyncHandler(controller.stats));

module.exports = router;
