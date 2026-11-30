const express = require('express');
const controller = require('../../controllers/admin/ideaController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];

router.get('/', ...adminGuard, controller.list);
router.get('/:id', ...adminGuard, controller.getById);
router.patch('/:id', ...adminGuard, controller.update);
router.patch('/:id/status', ...adminGuard, controller.updateStatus);
router.delete('/:id', ...adminGuard, controller.remove);

module.exports = router;