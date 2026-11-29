const express = require('express');
const multer = require('multer');
const controller = require('../../controllers/innovator/profileController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { uploadLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();
const guard = [authenticate, requireActive];
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', ...guard, controller.getMe);
router.patch('/', ...guard, controller.updateMe);
router.post('/avatar', ...guard, uploadLimiter, upload.single('avatar'), controller.uploadAvatar);
router.delete('/avatar', ...guard, controller.removeAvatar);
router.get('/stats', ...guard, controller.getMyStats);

module.exports = router;