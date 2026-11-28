const express = require('express');
const controller = require('../../controllers/innovator/collaborationController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');

const router = express.Router();
const guard = [authenticate, requireActive];

router.post('/', ...guard, controller.create);
router.get('/inbox', ...guard, controller.inbox);
router.get('/sent', ...guard, controller.sent);
router.get('/:id', ...guard, controller.getOne);
router.patch('/:id', ...guard, controller.respond);

module.exports = router;