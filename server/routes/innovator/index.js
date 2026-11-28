const router = require('express').Router();

router.use('/profile', require('./profile'));
router.use('/settings', require('./settings'));
router.use('/innovations', require('./innovations'));
router.use('/ideas', require('./ideas'));
router.use('/collaborations', require('./collaborations'));
router.use('/comments', require('./comments'));
router.use('/conversations', require('./conversations'));
router.use('/notifications', require('./notifications'));

module.exports = router;