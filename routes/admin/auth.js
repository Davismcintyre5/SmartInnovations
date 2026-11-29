const express = require('express');
const controller = require('../../controllers/admin/authController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');
const { authLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();

router.post('/login', authLimiter, controller.login);
router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);
router.get('/me', authenticate, requireActive, requireRole('admin'), controller.me);
router.patch('/password', authenticate, requireActive, requireRole('admin'), controller.changePassword);

module.exports = router;