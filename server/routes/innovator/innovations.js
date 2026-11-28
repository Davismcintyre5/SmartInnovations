const express = require('express');
const multer = require('multer');
const controller = require('../../controllers/innovator/innovationController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { uploadLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();
const guard = [authenticate, requireActive];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
});

router.get('/', ...guard, controller.listMine);
router.post('/', ...guard, controller.create);
router.post('/suggest-tags', ...guard, controller.suggestTags);
router.get('/:id', ...guard, controller.getOwn);
router.patch('/:id', ...guard, controller.update);
router.delete('/:id', ...guard, controller.deleteOwn);
router.post('/:id/submit', ...guard, controller.submitForReview);
router.post('/:id/images', ...guard, uploadLimiter, upload.array('images', 6), controller.uploadImages);
router.delete('/:id/images/:publicId', ...guard, controller.removeImage);
router.patch('/:id/images/order', ...guard, controller.reorderImages);

module.exports = router;