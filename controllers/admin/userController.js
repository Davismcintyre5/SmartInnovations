const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const User = require('../../models/User');
const UserSettings = require('../../models/UserSettings');
const RefreshToken = require('../../models/RefreshToken');
const { getPagination, buildMeta } = require('../../utils/pagination');
const emailService = require('../../services/emailService');
const smsService = require('../../services/smsService');
const notificationService = require('../../services/notificationService');
const logger = require('../../utils/logger');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) {
    filter.$or = [
      { fullName: new RegExp(req.query.q, 'i') },
      { email: new RegExp(req.query.q, 'i') },
    ];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).populate('field', 'name slug');
  if (!user) throw ApiError.notFound('User not found');
  const settings = await UserSettings.findOne({ user: user._id });
  return apiResponse.success(res, { user, settings });
});

const approve = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.status === 'active') throw ApiError.badRequest('User is already active');

  user.status = 'active';
  user.approvedBy = req.user.id;
  user.approvedAt = new Date();
  user.rejectionReason = '';
  await user.save();

  notificationService.notify(user._id, {
    type: 'approval',
    title: 'Account approved',
    body: 'Your account has been approved. You can now sign in.',
    link: '/login',
  }).catch((e) => logger.warn('notify approve failed', { err: e.message }));

  emailService.sendApprovalEmail(user).catch((e) => logger.warn('approve email failed', { err: e.message }));
  smsService.sendApprovalSMS(user).catch((e) => logger.warn('approve sms failed', { err: e.message }));

  return apiResponse.success(res, user);
});

const reject = asyncHandler(async (req, res) => {
  const { reason } = req.body || {};
  if (!reason || !reason.trim()) throw ApiError.badRequest('reason is required');

  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  user.status = 'rejected';
  user.rejectionReason = reason.trim();
  await user.save();

  notificationService.notify(user._id, {
    type: 'rejection',
    title: 'Registration not approved',
    body: reason.trim(),
  }).catch((e) => logger.warn('notify reject failed', { err: e.message }));

  emailService.sendRejectionEmail(user, reason.trim()).catch((e) => logger.warn('reject email failed', { err: e.message }));
  smsService.sendRejectionSMS(user).catch((e) => logger.warn('reject sms failed', { err: e.message }));

  return apiResponse.success(res, user);
});

const inactivate = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'admin') throw ApiError.forbidden('Cannot inactivate an admin');

  user.status = 'inactive';
  await user.save();

  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { revokedAt: new Date() }
  );

  notificationService.notify(user._id, {
    type: 'status_change',
    title: 'Account deactivated',
    body: 'Your account has been deactivated.',
  }).catch((e) => logger.warn('notify inactivate failed', { err: e.message }));

  emailService.sendInactiveEmail(user).catch((e) => logger.warn('inactive email failed', { err: e.message }));

  return apiResponse.success(res, user);
});

const reactivate = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  user.status = 'active';
  await user.save();

  notificationService.notify(user._id, {
    type: 'status_change',
    title: 'Account reactivated',
    body: 'Your account has been reactivated.',
    link: '/login',
  }).catch((e) => logger.warn('notify reactivate failed', { err: e.message }));

  return apiResponse.success(res, user);
});

const changeRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (!['innovator', 'admin'].includes(role)) throw ApiError.badRequest('Invalid role');

  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  if (user.role === 'admin' && role === 'innovator') {
    const adminCount = await User.countDocuments({ role: 'admin', status: 'active' });
    if (adminCount <= 1) throw ApiError.badRequest('Cannot demote the last admin');
  }

  user.role = role;
  await user.save();
  return apiResponse.success(res, user);
});

module.exports = { list, getById, approve, reject, inactivate, reactivate, changeRole };