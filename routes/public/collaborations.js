const express = require('express');
const controller = require('../../controllers/public/collaborationController');
const { publicContactLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();

router.post('/', publicContactLimiter, controller.create);

module.exports = router;
