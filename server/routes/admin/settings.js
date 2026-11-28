const express = require('express');
const siteSettings = require('../../controllers/admin/settingsController');
const adminSettings = require('../../controllers/admin/adminSettingsController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];

router.get('/site', ...adminGuard, siteSettings.getSiteSettings);
router.patch('/site', ...adminGuard, siteSettings.updateSiteSettings);
router.get('/backup', ...adminGuard, adminSettings.get);
router.patch('/backup', ...adminGuard, adminSettings.update);

module.exports = router;