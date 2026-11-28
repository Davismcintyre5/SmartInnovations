const express = require('express');
const controller = require('../../controllers/public/commentController');

const router = express.Router();

router.get('/', controller.list);

module.exports = router;