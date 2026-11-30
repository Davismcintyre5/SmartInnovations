const express = require('express');
const multer = require('multer');
const controller = require('../../controllers/admin/innovationController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');
const { uploadLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
});

router.get('/', ...adminGuard, controller.list);
router.get('/:id', ...adminGuard, controller.getById);
router.patch('/:id', ...adminGuard, controller.update);
router.patch('/:id/status', ...adminGuard, controller.updateStatus);
router.patch('/:id/revision', ...adminGuard, controller.resolveRevision);
router.patch('/:id/feature', ...adminGuard, controller.feature);
router.post('/:id/images', ...adminGuard, uploadLimiter, upload.array('images', 6), controller.uploadImages);
router.delete('/:id/images/:publicId', ...adminGuard, controller.removeImage);
router.delete('/:id', ...adminGuard, controller.remove);

module.exports = router;