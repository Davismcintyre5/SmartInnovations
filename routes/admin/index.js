const router = require('express').Router();

router.use('/auth', require('./auth'));
router.use('/', require('./dashboard'));
router.use('/health', require('./health'));
router.use('/users', require('./users'));
router.use('/innovations', require('./innovations'));
router.use('/ideas', require('./ideas'));
router.use('/fields', require('./fields'));
router.use('/settings', require('./settings'));
router.use('/legal', require('./legal'));
router.use('/backups', require('./backups'));
router.use('/conversations', require('./conversations'));

module.exports = router;