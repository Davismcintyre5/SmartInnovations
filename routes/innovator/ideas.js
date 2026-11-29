const express = require('express');
const controller = require('../../controllers/innovator/ideaController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');

const router = express.Router();
const guard = [authenticate, requireActive];

router.get('/', ...guard, controller.listMine);
router.post('/', ...guard, controller.create);
router.get('/:id', ...guard, controller.getOwn);
router.patch('/:id', ...guard, controller.update);
router.delete('/:id', ...guard, controller.deleteOwn);
router.post('/:id/like', ...guard, controller.like);
router.delete('/:id/like', ...guard, controller.unlike);

module.exports = router;