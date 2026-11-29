const express = require('express');
const controller = require('../../controllers/public/fieldController');

const router = express.Router();

router.get('/', controller.list);

module.exports = router;