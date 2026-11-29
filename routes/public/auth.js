const express = require('express');
const controller = require('../../controllers/public/authController');
const { authenticate } = require('../../middleware/innovator/auth');
const { authLimiter } = require('../../middleware/global/rateLimiter');

const router = express.Router();

router.post('/register', authLimiter, controller.register);
router.post('/login', authLimiter, controller.login);
router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);
router.get('/me', authenticate, controller.me);
router.patch('/password', authenticate, controller.changePassword);
router.post('/forgot-password', authLimiter, controller.forgotPassword);
router.post('/reset-password', authLimiter, controller.resetPassword);
router.post('/verify-email', controller.verifyEmail);
router.post('/resend-verification', authenticate, authLimiter, controller.resendVerification);

module.exports = router;