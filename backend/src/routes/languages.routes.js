/**
 * Routes of /api/languages. Reading is public (the registration form needs it);
 * creating, updating and deleting require the administrator role.
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const controller = require('../controllers/language.controller');

const router = express.Router();
const adminOnly = [authenticate, requireRole('admin')];

router.get('/', asyncHandler(controller.list));
router.post('/', adminOnly, asyncHandler(controller.create));
router.put('/:id', adminOnly, asyncHandler(controller.update));
router.delete('/:id', adminOnly, asyncHandler(controller.remove));

module.exports = router;
