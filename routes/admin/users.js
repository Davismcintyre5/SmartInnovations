const express = require('express');
const controller = require('../../controllers/admin/userController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];

router.get('/', ...adminGuard, controller.list);
router.get('/:id', ...adminGuard, controller.getById);
router.delete('/:id', ...adminGuard, controller.remove);
router.patch('/:id/approve', ...adminGuard, controller.approve);
router.patch('/:id/reject', ...adminGuard, controller.reject);
router.patch('/:id/inactivate', ...adminGuard, controller.inactivate);
router.patch('/:id/reactivate', ...adminGuard, controller.reactivate);
router.patch('/:id/role', ...adminGuard, controller.changeRole);

module.exports = router;