/**
 * Routes of /api/connections and the messages inside a connection.
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/connection.controller');

const router = express.Router();
router.use(authenticate);

router.get('/', asyncHandler(controller.list));
router.post('/', asyncHandler(controller.send));
router.put('/:id', asyncHandler(controller.respond));
router.delete('/:id', asyncHandler(controller.remove));
router.get('/:id/messages', asyncHandler(controller.listMessages));
router.post('/:id/messages', asyncHandler(controller.sendMessage));

module.exports = router;
