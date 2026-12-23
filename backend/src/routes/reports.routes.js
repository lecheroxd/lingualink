/**
 * Routes of /api/reports (regular users) and /api/admin/reports (administrators).
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const controller = require('../controllers/report.controller');

const reportsRouter = express.Router();
reportsRouter.use(authenticate);
reportsRouter.post('/', asyncHandler(controller.create));

const adminReportsRouter = express.Router();
adminReportsRouter.use(authenticate, requireRole('admin'));
adminReportsRouter.get('/', asyncHandler(controller.list));
adminReportsRouter.put('/:id', asyncHandler(controller.update));
adminReportsRouter.delete('/:id', asyncHandler(controller.remove));

module.exports = { reportsRouter, adminReportsRouter };
