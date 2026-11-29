const express = require('express');
const controller = require('../../controllers/innovator/commentController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');

const router = express.Router();
const guard = [authenticate, requireActive];

router.post('/', ...guard, controller.create);
router.patch('/:id', ...guard, controller.update);
router.delete('/:id', ...guard, controller.remove);

module.exports = router;