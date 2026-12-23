/**
 * Routes of /api/messages (edit / delete an own message).
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/message.controller');

const router = express.Router();
router.use(authenticate);

router.put('/:id', asyncHandler(controller.edit));
router.delete('/:id', asyncHandler(controller.remove));

module.exports = router;
