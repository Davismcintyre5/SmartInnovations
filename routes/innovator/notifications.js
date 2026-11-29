const express = require('express');
const controller = require('../../controllers/innovator/notificationController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');

const router = express.Router();
const guard = [authenticate, requireActive];

router.get('/', ...guard, controller.list);
router.get('/unread-count', ...guard, controller.unreadCount);
router.patch('/read-all', ...guard, controller.markAllRead);
router.patch('/:id/read', ...guard, controller.markRead);

module.exports = router;