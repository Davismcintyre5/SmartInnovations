const express = require('express');
const controller = require('../../controllers/admin/healthController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];

router.get('/', ...adminGuard, controller.details);

module.exports = router;