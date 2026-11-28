const express = require('express');
const controller = require('../../controllers/public/settingsController');

const router = express.Router();

router.get('/public', controller.getPublicSettings);

module.exports = router;