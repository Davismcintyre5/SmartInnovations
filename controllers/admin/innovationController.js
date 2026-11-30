const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Innovation = require('../../models/Innovation');
const Comment = require('../../models/Comment');
const CollaborationRequest = require('../../models/CollaborationRequest');
const Conversation = require('../../models/Conversation');
const Notification = require('../../models/Notification');
const { getPagination, buildMeta } = require('../../utils/pagination');
const pick = require('../../utils/pick');
const cloudinaryService = require('../../services/cloudinaryService');
const emailService = require('../../services/emailService');
const smsService = require('../../services/smsService');
const notificationService = require('../../services/notificationService');
const env = require('../../config/env');
const logger = require('../../utils/logger');

const EDITABLE = [
  'title', 'oneLiner', 'field', 'tags', 'problem', 'solution',
  'stage', 'videoUrl', 'collaborationNeeds',
];

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status === 'pending') {
    filter.$or = [
      { status: 'pending' },
      { 'pendingRevision.status': 'pending' },
    ];
  } else if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.field) filter.field = req.query.field;
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.q) filter.title = new RegExp(req.query.q, 'i');

  const [items, total] = await Promise.all([
    Innovation.find(filter)
      .populate('owner', 'fullName email profession avatarUrl')
      .populate('field', 'name slug')
      .populate('pendingRevision.field', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Innovation.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getById = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id)
    .populate('owner', 'fullName email profession avatarUrl')
    .populate('field', 'name slug')
    .populate('pendingRevision.field', 'name slug');
  if (!doc) throw ApiError.notFound('Innovation not found');
  return apiResponse.success(res, doc);
});

const update = asyncHandler(async (req, res) => {
  const incoming = pick(req.body || {}, EDITABLE);
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  if (doc.pendingRevision) {
    throw ApiError.conflict('Resolve the innovator revision before editing this innovation');
  }
  Object.assign(doc, incoming);
  await doc.save();
  return apiResponse.success(res, doc);
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body || {};
  const allowed = ['pending', 'published', 'rejected', 'inactive'];
  if (!allowed.includes(status)) throw ApiError.badRequest('Invalid status');
  const rejectionReason = typeof reason === 'string' ? reason.trim() : '';
  if (status === 'rejected' && !rejectionReason) {
    throw ApiError.badRequest('A rejection reason is required');
  }

  const doc = await Innovation.findById(req.params.id).populate('owner', 'fullName email phone whatsapp');
  if (!doc) throw ApiError.notFound('Innovation not found');
  if (doc.pendingRevision) {
    throw ApiError.conflict('Resolve the innovator revision before changing its status');
  }

  doc.status = status;
  doc.rejectionReason = status === 'rejected' ? rejectionReason : '';
  await doc.save();

  const link = `${env.APP_URL}/innovations/${doc._id}`;
  notificationService.notify(doc.owner._id, {
    type: 'status_change',
    title: `Innovation ${status}`,
    body: reason || '',
    link,
  }).catch((e) => logger.warn('notify innovation status failed', { err: e.message }));

  emailService.sendInnovationStatusEmail({
    owner: doc.owner,
    innovation: doc,
    status,
    reason,
    link,
  }).catch((e) => logger.warn('innovation status email failed', { err: e.message }));

  if (status === 'published') {
    smsService.sendInnovationPublishedSMS({ owner: doc.owner, innovation: doc })
      .catch((e) => logger.warn('innovation published sms failed', { err: e.message }));
  }

  return apiResponse.success(res, doc);
});

const resolveRevision = asyncHandler(async (req, res) => {
  const { decision, reason } = req.body || {};
  if (!['approve', 'reject'].includes(decision)) {
    throw ApiError.badRequest('Invalid revision decision');
  }
  const rejectionReason = typeof reason === 'string' ? reason.trim() : '';
  if (decision === 'reject' && !rejectionReason) {
    throw ApiError.badRequest('A rejection reason is required');
  }

  const doc = await Innovation.findById(req.params.id)
    .populate('owner', 'fullName email phone whatsapp')
    .populate('field', 'name slug')
    .populate('pendingRevision.field', 'name slug');
  if (!doc) throw ApiError.notFound('Innovation not found');
  if (doc.status !== 'published' || !doc.pendingRevision || doc.pendingRevision.status !== 'pending') {
    throw ApiError.conflict('There is no pending update to review');
  }

  let mediaCleanupFailures = 0;
  if (decision === 'approve') {
    const previousMediaIds = doc.images.map((image) => image.publicId);
    const revision = doc.pendingRevision;
    for (const field of EDITABLE) {
      doc[field] = field === 'field'
        ? revision.field._id || revision.field
        : revision[field];
    }
    doc.images = revision.images.map((image) => ({
      url: image.url,
      publicId: image.publicId,
    }));
    const nextMediaIds = new Set(doc.images.map((image) => image.publicId));
    const removedMediaIds = [...new Set(previousMediaIds)]
      .filter((publicId) => !nextMediaIds.has(publicId));
    doc.pendingRevision = null;
    doc.rejectionReason = '';
    await doc.save();

    if (removedMediaIds.length) {
      const cleanupResults = await cloudinaryService.deleteMany(removedMediaIds);
      mediaCleanupFailures = cleanupResults.filter((result) => result.deleted === false).length;
    }
  } else {
    doc.pendingRevision.status = 'rejected';
    doc.pendingRevision.rejectionReason = rejectionReason;
    await doc.save();
  }

  const approved = decision === 'approve';
  const message = approved
    ? 'Your submitted changes have been approved and are now public.'
    : 'Your submitted changes were not approved. Review the reason and update your revision.';
  const portalLink = `${env.APP_URL}/portal/innovations/${doc._id}`;
  const link = approved ? `${env.APP_URL}/innovations/${doc._id}` : portalLink;
  notificationService.notify(doc.owner._id, {
    type: 'status_change',
    title: approved ? 'Innovation update approved' : 'Changes requested on innovation',
    body: approved ? message : `${message} Reason: ${rejectionReason}`,
    link,
  }).catch((e) => logger.warn('notify innovation revision decision failed', { err: e.message }));

  emailService.sendInnovationRevisionStatusEmail({
    owner: doc.owner,
    innovation: doc,
    status: approved ? 'approved' : 'rejected',
    reason: rejectionReason,
    link,
  }).catch((e) => logger.warn('innovation revision email failed', { err: e.message }));

  const updatedDoc = await Innovation.findById(doc._id)
    .populate('owner', 'fullName email profession avatarUrl')
    .populate('field', 'name slug')
    .populate('pendingRevision.field', 'name slug');
  if (!updatedDoc) throw ApiError.notFound('Innovation not found');
  return apiResponse.success(res, { innovation: updatedDoc, mediaCleanupFailures });
});

const feature = asyncHandler(async (req, res) => {
  const { featured } = req.body || {};
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  doc.featured = Boolean(featured);
  await doc.save();
  return apiResponse.success(res, doc);
});

const uploadImages = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  if (doc.pendingRevision) {
    throw ApiError.conflict('Resolve the innovator revision before editing this innovation');
  }
  if (!req.files || req.files.length === 0) throw ApiError.badRequest('No files uploaded');

  const uploaded = await cloudinaryService.uploadMany(
    req.files,
    `rvnp/innovations/${doc._id}`,
    doc.images.length
  );
  doc.images.push(...uploaded);
  await doc.save();
  return apiResponse.success(res, doc);
});

const removeImage = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  if (doc.pendingRevision) {
    throw ApiError.conflict('Resolve the innovator revision before editing this innovation');
  }
  const { publicId } = req.params;
  const idx = doc.images.findIndex((i) => i.publicId === publicId);
  if (idx === -1) throw ApiError.notFound('Image not found');

  await cloudinaryService.deleteOne(publicId);
  doc.images.splice(idx, 1);
  await doc.save();
  return apiResponse.success(res, doc);
});

const remove = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let mediaIds = [];

  try {
    await session.withTransaction(async () => {
      const doc = await Innovation.findById(req.params.id).session(session);
      if (!doc) throw ApiError.notFound('Innovation not found');
      mediaIds = [
        ...doc.images.map((image) => image.publicId),
        ...(doc.pendingRevision ? doc.pendingRevision.images.map((image) => image.publicId) : []),
      ];

      const comments = await Comment.find({
        targetType: 'innovation',
        targetId: doc._id,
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

      await CollaborationRequest.deleteMany({ innovation: doc._id }, { session });
      await Conversation.updateMany(
        { innovation: doc._id },
        { $set: { innovation: null } },
        { session }
      );
      await Notification.deleteMany({
        link: `${env.APP_URL}/innovations/${doc._id}`,
      }, { session });
      await Innovation.deleteOne({ _id: doc._id }, { session });
    });
  } finally {
    await session.endSession();
  }

  const cleanupResults = await cloudinaryService.deleteMany([...new Set(mediaIds.filter(Boolean))]);
  const mediaCleanupFailures = cleanupResults.filter((result) => result.deleted === false).length;
  return apiResponse.success(res, { deleted: true, mediaCleanupFailures });
});

module.exports = {
  list,
  getById,
  update,
  updateStatus,
  resolveRevision,
  feature,
  uploadImages,
  removeImage,
  remove,
};