const express = require('express');
const conversation = require('../../controllers/admin/conversationController');
const message = require('../../controllers/admin/messageController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');
const { messageLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];

router.get('/', ...adminGuard, conversation.list);
router.post('/', ...adminGuard, conversation.create);
router.get('/:id', ...adminGuard, conversation.getOne);
router.post('/:id/messages', ...adminGuard, messageLimiter, message.send);

module.exports = router;