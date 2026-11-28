const router = require('express').Router();

router.use('/auth', require('./auth'));
router.use('/innovations', require('./innovations'));
router.use('/ideas', require('./ideas'));
router.use('/comments', require('./comments'));
router.use('/fields', require('./fields'));
router.use('/settings', require('./settings'));
router.use('/legal', require('./legal'));

module.exports = router;