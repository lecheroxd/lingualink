/**
 * Routes of /api/admin (administrator role required).
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const controller = require('../controllers/admin.controller');

const router = express.Router();
router.use(authenticate, requireRole('admin'));

router.get('/stats', asyncHandler(controller.stats));
router.get('/users', asyncHandler(controller.listUsers));
router.put('/users/:id', asyncHandler(controller.updateUser));
router.delete('/users/:id', asyncHandler(controller.deleteUser));

module.exports = router;
