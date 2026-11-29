const express = require('express');
const controller = require('../../controllers/admin/dashboardController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];

router.get('/stats', ...adminGuard, controller.getStats);

module.exports = router;