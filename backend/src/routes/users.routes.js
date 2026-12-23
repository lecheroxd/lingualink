/**
 * Routes of /api/users (every route requires a valid token).
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/user.controller');

const router = express.Router();
router.use(authenticate);

router.put('/me', asyncHandler(controller.updateProfile));
router.put('/me/password', asyncHandler(controller.changePassword));
router.delete('/me', asyncHandler(controller.deleteAccount));
router.get('/me/languages', asyncHandler(controller.listLanguages));
router.post('/me/languages', asyncHandler(controller.addLanguage));
router.put('/me/languages/:id', asyncHandler(controller.updateLanguage));
router.delete('/me/languages/:id', asyncHandler(controller.removeLanguage));
router.get('/:id', asyncHandler(controller.getPublicProfile));

module.exports = router;
