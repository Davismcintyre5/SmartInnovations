const express = require('express');
const conversation = require('../../controllers/innovator/conversationController');
const message = require('../../controllers/innovator/messageController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { messageLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();
const guard = [authenticate, requireActive];

router.get('/', ...guard, conversation.list);
router.post('/', ...guard, conversation.getOrCreate);
router.get('/:id', ...guard, conversation.getOne);
router.patch('/:id/archive', ...guard, conversation.archive);
router.delete('/:id', ...guard, conversation.remove);
router.post('/:id/messages', ...guard, messageLimiter, message.send);
router.patch('/:id/read', ...guard, message.markRead);

module.exports = router;