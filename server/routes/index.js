const router = require('express').Router();

router.use('/', require('./public'));
router.use('/innovator', require('./innovator'));
router.use('/admin', require('./admin'));

module.exports = router;