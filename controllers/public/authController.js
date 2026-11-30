const crypto = require('crypto');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const User = require('../../models/User');
const UserSettings = require('../../models/UserSettings');
const RefreshToken = require('../../models/RefreshToken');
const PasswordResetToken = require('../../models/PasswordResetToken');
const EmailVerificationToken = require('../../models/EmailVerificationToken');
const SiteSettings = require('../../models/SiteSettings');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../../utils/jwt');
const { hashPassword, comparePassword } = require('../../utils/password');
const emailService = require('../../services/emailService');
const smsService = require('../../services/smsService');
const notificationService = require('../../services/notificationService');
const logger = require('../../utils/logger');
const env = require('../../config/env');
const { getUserRoles } = require('../../utils/userRoles');

function sha256(v) {
  return crypto.createHash('sha256').update(v).digest('hex');
}

function cookieOpts() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

const register = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getSingleton();
  if (!settings.registrationOpen) throw ApiError.forbidden('Registration is currently closed');

  const {
    fullName, email, password, phone, whatsapp, location, profession,
    field, bio, skills, linkedinUrl, portfolioUrl,
  } = req.body || {};

  if (!fullName || !email || !password) {
    throw ApiError.badRequest('fullName, email and password are required');
  }
  if (password.length < 8) throw ApiError.badRequest('Password must be at least 8 characters');

  const cleanEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: cleanEmail });
  if (existing) throw ApiError.conflict('Email already registered');

  const user = await User.create({
    fullName: fullName.trim(),
    email: cleanEmail,
    password,
    phone: phone || '',
    whatsapp: whatsapp || '',
    location: location || '',
    profession: profession || '',
    field: field || null,
    bio: bio || '',
    skills: Array.isArray(skills) ? skills : [],
    linkedinUrl: linkedinUrl || '',
    portfolioUrl: portfolioUrl || '',
    role: 'innovator',
    status: 'pending',
  });

  await UserSettings.create({ user: user._id });

  const token = crypto.randomBytes(32).toString('hex');
  await EmailVerificationToken.create({
    user: user._id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    ip: req.ip,
    userAgent: req.headers['user-agent'] || '',
  });
  const verifyUrl = `${env.APP_URL}/verify-email?token=${token}`;

  emailService.sendPendingApprovalEmail(user).catch((e) => logger.warn('pending email failed', { err: e.message }));
  emailService.sendNewRegistrationAdminEmails(user).catch((e) => logger.warn('admin notify email failed', { err: e.message }));
  emailService.sendVerifyEmail(user, verifyUrl).catch((e) => logger.warn('verify email failed', { err: e.message }));
  notificationService.notifyAdmins({
    type: 'system',
    title: 'New innovator awaiting approval',
    body: `${user.fullName} (${user.profession || 'N/A'}) registered`,
    link: '/admin/users?status=pending',
    meta: { userId: user._id.toString() },
  }).catch((e) => logger.warn('admin notify failed', { err: e.message }));

  return apiResponse.success(res, { user: user.toJSON() }, undefined, 201);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw ApiError.badRequest('email and password are required');

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid credentials');

  const match = await user.comparePassword(password);
  if (!match) throw ApiError.unauthorized('Invalid credentials');

  if (user.status === 'pending') throw ApiError.forbidden('Account pending approval');
  if (user.status === 'rejected') {
    throw ApiError.forbidden(user.rejectionReason || 'Registration not approved');
  }
  if (user.status === 'inactive') throw ApiError.forbidden('Account inactive');

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await RefreshToken.create({
    user: user._id,
    tokenHash: sha256(refreshToken),
    family: crypto.randomUUID(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip,
  });

  user.lastLoginAt = new Date();
  await user.save();

  res.cookie('refreshToken', refreshToken, cookieOpts());

  return apiResponse.success(res, {
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      roles: getUserRoles(user),
      status: user.status,
      avatarUrl: user.avatarUrl,
      emailVerified: user.emailVerified,
    },
    accessToken,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies && req.cookies.refreshToken;
  if (!token) throw ApiError.unauthorized('No refresh token');

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const stored = await RefreshToken.findOne({ tokenHash: sha256(token) });
  if (!stored || stored.revokedAt) throw ApiError.unauthorized('Refresh token revoked');

  const user = await User.findById(payload.id);
  if (!user || user.status !== 'active') throw ApiError.forbidden('Account not active');

  await RefreshToken.updateOne({ _id: stored._id }, { revokedAt: new Date() });

  const newRefresh = signRefreshToken(user);
  await RefreshToken.create({
    user: user._id,
    tokenHash: sha256(newRefresh),
    family: stored.family,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip,
  });

  res.cookie('refreshToken', newRefresh, cookieOpts());
  return apiResponse.success(res, { accessToken: signAccessToken(user) });
});

const logout = asyncHandler(async (req, res) => {
  const token = req.cookies && req.cookies.refreshToken;
  if (token) {
    await RefreshToken.updateOne({ tokenHash: sha256(token) }, { revokedAt: new Date() });
  }
  res.clearCookie('refreshToken', { path: '/' });
  return apiResponse.success(res, { loggedOut: true });
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('field', 'name slug');
  if (!user) throw ApiError.notFound('User not found');
  const settings = await UserSettings.findOne({ user: user._id });
  return apiResponse.success(res, { user, settings });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    throw ApiError.badRequest('currentPassword and newPassword are required');
  }
  if (newPassword.length < 8) throw ApiError.badRequest('Password must be at least 8 characters');

  const user = await User.findById(req.user.id).select('+password');
  if (!user) throw ApiError.notFound('User not found');

  const match = await comparePassword(currentPassword, user.password);
  if (!match) throw ApiError.unauthorized('Current password incorrect');

  user.password = await hashPassword(newPassword);
  await user.save();

  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
  res.clearCookie('refreshToken', { path: '/' });

  emailService.sendPasswordChangedEmail(user).catch((e) => logger.warn('password changed email failed', { err: e.message }));

  return apiResponse.success(res, { changed: true });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email) throw ApiError.badRequest('email is required');

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (user && user.status === 'active') {
    const token = crypto.randomBytes(32).toString('hex');
    await PasswordResetToken.create({
      user: user._id,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + Number(env.PASSWORD_RESET_TTL_MINUTES || 60) * 60 * 1000),
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
    });
    const resetUrl = `${env.APP_URL}/reset-password?token=${token}`;
    emailService.sendPasswordResetEmail(user, resetUrl).catch((e) => logger.warn('reset email failed', { err: e.message }));
  }

  return apiResponse.success(res, {
    message: 'If that email exists, a reset link has been sent',
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (!token || !newPassword) throw ApiError.badRequest('token and newPassword are required');
  if (newPassword.length < 8) throw ApiError.badRequest('Password must be at least 8 characters');

  const hash = sha256(token);
  const record = await PasswordResetToken.findOne({ tokenHash: hash });
  if (!record || record.usedAt) throw ApiError.badRequest('Invalid or used token');
  if (record.expiresAt < new Date()) throw ApiError.badRequest('Token expired');

  const user = await User.findById(record.user);
  if (!user) throw ApiError.notFound('User not found');

  user.password = await hashPassword(newPassword);
  await user.save();

  record.usedAt = new Date();
  await record.save();

  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });

  emailService.sendPasswordChangedEmail(user).catch((e) => logger.warn('password changed email failed', { err: e.message }));

  return apiResponse.success(res, { reset: true });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body || {};
  if (!token) throw ApiError.badRequest('token is required');

  const record = await EmailVerificationToken.findOne({ tokenHash: sha256(token) });
  if (!record || record.usedAt) throw ApiError.badRequest('Invalid or used token');
  if (record.expiresAt < new Date()) throw ApiError.badRequest('Token expired');

  const user = await User.findById(record.user);
  if (!user) throw ApiError.notFound('User not found');

  user.emailVerified = true;
  user.emailVerifiedAt = new Date();
  await user.save();

  record.usedAt = new Date();
  await record.save();

  return apiResponse.success(res, { verified: true });
});

const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.emailVerified) throw ApiError.badRequest('Email already verified');

  const token = crypto.randomBytes(32).toString('hex');
  await EmailVerificationToken.create({
    user: user._id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    ip: req.ip,
    userAgent: req.headers['user-agent'] || '',
  });
  const verifyUrl = `${env.APP_URL}/verify-email?token=${token}`;
  await emailService.sendVerifyEmail(user, verifyUrl);

  return apiResponse.success(res, { sent: true });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
};