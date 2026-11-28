const express = require('express');
const controller = require('../../controllers/innovator/settingsController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');

const router = express.Router();
const guard = [authenticate, requireActive];

router.get('/', ...guard, controller.getMySettings);
router.patch('/', ...guard, controller.updateMySettings);

module.exports = router;