const crypto = require('crypto');
const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const User = require('../../models/User');
const AdminSettings = require('../../models/AdminSettings');
const AuditLog = require('../../models/AuditLog');
const Backup = require('../../models/Backup');
const CollaborationRequest = require('../../models/CollaborationRequest');
const Comment = require('../../models/Comment');
const Conversation = require('../../models/Conversation');
const EmailVerificationToken = require('../../models/EmailVerificationToken');
const Idea = require('../../models/Idea');
const Innovation = require('../../models/Innovation');
const LegalDocument = require('../../models/LegalDocument');
const Message = require('../../models/Message');
const Notification = require('../../models/Notification');
const PasswordResetToken = require('../../models/PasswordResetToken');
const SiteSettings = require('../../models/SiteSettings');
const UserSettings = require('../../models/UserSettings');
const RefreshToken = require('../../models/RefreshToken');
const { getPagination, buildMeta } = require('../../utils/pagination');
const emailService = require('../../services/emailService');
const smsService = require('../../services/smsService');
const notificationService = require('../../services/notificationService');
const cloudinaryService = require('../../services/cloudinaryService');
const logger = require('../../utils/logger');
const { hasRole, roleQuery } = require('../../utils/userRoles');

async function findManageableUser(id) {
  const user = await User.findOne({ _id: id, deletedAt: null });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { deletedAt: null };
  const clauses = [];
  if (req.query.status) filter.status = req.query.status;
  if (req.query.role) {
    if (typeof req.query.role !== 'string' || !['innovator', 'admin'].includes(req.query.role)) {
      throw ApiError.badRequest('Invalid role filter');
    }
    clauses.push(roleQuery(req.query.role));
  }
  if (req.query.q) {
    clauses.push({ $or: [
      { fullName: new RegExp(req.query.q, 'i') },
      { email: new RegExp(req.query.q, 'i') },
    ] });
  }
  if (clauses.length) filter.$and = clauses;

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getById = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, deletedAt: null }).populate('field', 'name slug');
  if (!user) throw ApiError.notFound('User not found');
  const settings = await UserSettings.findOne({ user: user._id });
  return apiResponse.success(res, { user, settings });
});

const approve = asyncHandler(async (req, res) => {
  const user = await findManageableUser(req.params.id);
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

  const user = await findManageableUser(req.params.id);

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
  const user = await findManageableUser(req.params.id);
  if (hasRole(user, 'admin')) throw ApiError.forbidden('Cannot inactivate an admin');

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
  const user = await findManageableUser(req.params.id);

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

  const user = await findManageableUser(req.params.id);

  if (hasRole(user, 'admin') && role === 'innovator') {
    const adminCount = await User.countDocuments({
      ...roleQuery('admin'),
      status: 'active',
    });
    if (adminCount <= 1) throw ApiError.badRequest('Cannot demote the last admin');
  }

  user.role = role;
  user.roles = role === 'admin' ? ['innovator', 'admin'] : ['innovator'];
  await user.save();
  return apiResponse.success(res, user);
});

const remove = asyncHandler(async (req, res) => {
  const { mode } = req.body || {};
  if (!['keep-content', 'delete-all'].includes(mode)) {
    throw ApiError.badRequest('mode must be keep-content or delete-all');
  }

  const existingUser = await findManageableUser(req.params.id);
  if (existingUser._id.toString() === req.user.id) {
    throw ApiError.forbidden('You cannot delete your own account');
  }

  let mediaIds = [];
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      mediaIds = [];
      const user = await User.findOne({ _id: existingUser._id, deletedAt: null }).session(session);
      if (!user) throw ApiError.notFound('User not found');

      if (hasRole(user, 'admin') && user.status === 'active') {
        const activeAdminCount = await User.countDocuments({
          ...roleQuery('admin'),
          status: 'active',
          deletedAt: null,
        }).session(session);
        if (activeAdminCount <= 1) {
          throw ApiError.badRequest('Cannot delete the last active admin');
        }
      }

      const userId = user._id;
      const oldEmail = user.email;

      if (mode === 'keep-content') {
        if (user.avatarPublicId) mediaIds.push(user.avatarPublicId);

        user.fullName = 'Deleted user';
        user.email = `deleted-${userId.toString()}@deleted.invalid`;
        user.password = crypto.randomBytes(48).toString('hex');
        user.avatarUrl = '';
        user.avatarPublicId = '';
        user.location = '';
        user.phone = '';
        user.whatsapp = '';
        user.profession = '';
        user.field = null;
        user.bio = '';
        user.skills = [];
        user.linkedinUrl = '';
        user.portfolioUrl = '';
        user.role = 'innovator';
        user.roles = ['innovator'];
        user.status = 'inactive';
        user.emailVerified = false;
        user.emailVerifiedAt = null;
        user.approvedBy = null;
        user.approvedAt = null;
        user.rejectionReason = '';
        user.lastLoginAt = null;
        user.deletedAt = new Date();
        await user.save({ session });

        await UserSettings.deleteOne({ user: userId }, { session });
        await AdminSettings.deleteOne({ user: userId }, { session });
        await RefreshToken.deleteMany({ user: userId }, { session });
        await PasswordResetToken.deleteMany({ user: userId }, { session });
        await EmailVerificationToken.deleteMany({ user: userId }, { session });
      } else {
        const ownedInnovations = await Innovation.find({ owner: userId })
          .select('images.publicId')
          .session(session);
        const innovationIds = ownedInnovations.map((innovation) => innovation._id);
        const ownedIdeas = await Idea.find({ author: userId }).select('_id').session(session);
        const ideaIds = ownedIdeas.map((idea) => idea._id);

        if (user.avatarPublicId) mediaIds.push(user.avatarPublicId);
        for (const innovation of ownedInnovations) {
          mediaIds.push(...innovation.images.map((image) => image.publicId));
        }

        const conversations = await Conversation.find({
          $or: [
            { participants: userId },
            { hiddenFor: userId },
            { startedBy: userId },
            { innovation: { $in: innovationIds } },
          ],
        }).select('_id').session(session);
        const conversationIds = conversations.map((conversation) => conversation._id);

        const comments = await Comment.find({
          $or: [
            { author: userId },
            { targetType: 'innovation', targetId: { $in: innovationIds } },
            { targetType: 'idea', targetId: { $in: ideaIds } },
          ],
        }).select('_id').session(session);
        const commentIds = comments.map((comment) => comment._id);
        if (commentIds.length) {
          await Comment.updateMany(
            { parentComment: { $in: commentIds } },
            { $set: { parentComment: null } },
            { session }
          );
          await Comment.deleteMany({ _id: { $in: commentIds } }, { session });
        }

        const likedIdeas = await Idea.find({ likes: userId }).select('likes likesCount').session(session);
        for (const idea of likedIdeas) {
          idea.likes = idea.likes.filter((likedBy) => likedBy.toString() !== userId.toString());
          idea.likesCount = idea.likes.length;
          await idea.save({ session });
        }

        await CollaborationRequest.deleteMany({
          $or: [
            { fromUser: userId },
            { toUser: userId },
            { innovation: { $in: innovationIds } },
          ],
        }, { session });
        await Message.deleteMany({
          $or: [
            { sender: userId },
            { conversation: { $in: conversationIds } },
          ],
        }, { session });
        await Conversation.deleteMany({ _id: { $in: conversationIds } }, { session });
        await Innovation.deleteMany({ _id: { $in: innovationIds } }, { session });
        await Idea.deleteMany({ $or: [{ _id: { $in: ideaIds } }, { author: userId }] }, { session });

        await UserSettings.deleteOne({ user: userId }, { session });
        await AdminSettings.deleteOne({ user: userId }, { session });
        await RefreshToken.deleteMany({ user: userId }, { session });
        await PasswordResetToken.deleteMany({ user: userId }, { session });
        await EmailVerificationToken.deleteMany({ user: userId }, { session });
        await AuditLog.deleteMany({
          $or: [
            { admin: userId },
            { targetModel: 'User', targetId: userId },
          ],
        }, { session });
        await User.updateMany(
          { approvedBy: userId },
          { $set: { approvedBy: null } },
          { session }
        );
        await SiteSettings.updateOne(
          { _id: 'site', updatedBy: userId },
          { $set: { updatedBy: null } },
          { session }
        );
        await LegalDocument.updateMany(
          { updatedBy: userId },
          { $set: { updatedBy: null } },
          { session }
        );
        await User.deleteOne({ _id: userId }, { session });
      }

      await Notification.deleteMany({
        $or: [{ user: userId }, { 'meta.userId': userId.toString() }],
      }, { session });
      await Backup.updateMany(
        { createdBy: userId },
        { $set: { createdBy: null } },
        { session }
      );
      await Backup.updateMany(
        { emailedTo: oldEmail },
        { $pull: { emailedTo: oldEmail } },
        { session }
      );
      await AdminSettings.updateMany(
        { 'backup.emailRecipients': oldEmail },
        { $pull: { 'backup.emailRecipients': oldEmail } },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  const cleanupResults = await cloudinaryService.deleteMany([...new Set(mediaIds.filter(Boolean))]);
  const mediaCleanupFailures = cleanupResults.filter((result) => result.deleted === false).length;

  return apiResponse.success(res, {
    mode,
    mediaCleanupFailures,
  });
});

module.exports = { list, getById, approve, reject, inactivate, reactivate, changeRole, remove };