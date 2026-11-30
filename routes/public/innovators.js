const express = require('express');
const controller = require('../../controllers/public/innovatorController');
const { optionalAuthenticate } = require('../../middleware/public/optionalAuthenticate');

const router = express.Router();

router.get('/:id', optionalAuthenticate, controller.getById);

module.exports = router;
