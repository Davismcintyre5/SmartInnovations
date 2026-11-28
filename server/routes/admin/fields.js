const express = require('express');
const controller = require('../../controllers/admin/fieldController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];

router.get('/', ...adminGuard, controller.list);
router.post('/', ...adminGuard, controller.create);
router.patch('/reorder', ...adminGuard, controller.reorder);
router.patch('/:id', ...adminGuard, controller.update);
router.delete('/:id', ...adminGuard, controller.remove);
router.patch('/:id/reactivate', ...adminGuard, controller.reactivate);

module.exports = router;