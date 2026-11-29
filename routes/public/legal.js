const express = require('express');
const controller = require('../../controllers/public/legalController');

const router = express.Router();

router.get('/', controller.list);
router.get('/:slug', controller.getBySlug);

module.exports = router;