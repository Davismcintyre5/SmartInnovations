const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const User = require('../../models/User');
const UserSettings = require('../../models/UserSettings');
const RefreshToken = require('../../models/RefreshToken');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../../utils/jwt');
const { hashPassword, comparePassword } = require('../../utils/password');
const crypto = require('crypto');
const env = require('../../config/env');
const { hasRole, getUserRoles } = require('../../utils/userRoles');

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw ApiError.badRequest('email and password are required');

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid credentials');

  const match = await user.comparePassword(password);
  if (!match) throw ApiError.unauthorized('Invalid credentials');

  if (!hasRole(user, 'admin')) throw ApiError.forbidden('Admin access only');
  if (user.status !== 'active') throw ApiError.forbidden(`Account is ${user.status}`);

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  const family = crypto.randomUUID();
  await RefreshToken.create({
    user: user._id,
    tokenHash: sha256(refreshToken),
    family,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip,
  });

  user.lastLoginAt = new Date();
  await user.save();

  res.cookie('refreshToken', refreshToken, refreshCookieOptions());

  return apiResponse.success(res, {
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      roles: getUserRoles(user),
      status: user.status,
      avatarUrl: user.avatarUrl,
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

  const hash = sha256(token);
  const stored = await RefreshToken.findOne({ tokenHash: hash });
  if (!stored || stored.revokedAt) throw ApiError.unauthorized('Refresh token revoked');

  const user = await User.findById(payload.id);
  if (!user || !hasRole(user, 'admin') || user.status !== 'active') {
    throw ApiError.forbidden('Admin access only');
  }

  await RefreshToken.updateOne({ _id: stored._id }, { revokedAt: new Date() });

  const newAccess = signAccessToken(user);
  const newRefresh = signRefreshToken(user);

  await RefreshToken.create({
    user: user._id,
    tokenHash: sha256(newRefresh),
    family: stored.family,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip,
    replacedBy: null,
  });

  res.cookie('refreshToken', newRefresh, refreshCookieOptions());
  return apiResponse.success(res, { accessToken: newAccess });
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

  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { revokedAt: new Date() }
  );

  res.clearCookie('refreshToken', { path: '/' });
  return apiResponse.success(res, { changed: true });
});

module.exports = { login, refresh, logout, me, changePassword };