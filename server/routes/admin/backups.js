const express = require('express');
const multer = require('multer');
const controller = require('../../controllers/admin/backupController');
const { authenticate } = require('../../middleware/innovator/auth');
const { requireActive } = require('../../middleware/innovator/requireActive');
const { requireRole } = require('../../middleware/admin/requireRole');

const router = express.Router();
const adminGuard = [authenticate, requireActive, requireRole('admin')];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.get('/', ...adminGuard, controller.list);
router.post('/', ...adminGuard, controller.create);
router.post('/restore', ...adminGuard, upload.single('file'), controller.restore);
router.get('/:id/download', ...adminGuard, controller.download);
router.post('/:id/email', ...adminGuard, controller.email);
router.delete('/:id', ...adminGuard, controller.remove);

module.exports = router;