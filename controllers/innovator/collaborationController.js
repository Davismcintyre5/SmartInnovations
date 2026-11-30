const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const CollaborationRequest = require('../../models/CollaborationRequest');
const Innovation = require('../../models/Innovation');
const User = require('../../models/User');
const UserSettings = require('../../models/UserSettings');
const Conversation = require('../../models/Conversation');
const { getPagination, buildMeta } = require('../../utils/pagination');
const emailService = require('../../services/emailService');
const smsService = require('../../services/smsService');
const notificationService = require('../../services/notificationService');
const env = require('../../config/env');
const logger = require('../../utils/logger');

const create = asyncHandler(async (req, res) => {
  const { innovationId, message } = req.body || {};
  const contactMessage = typeof message === 'string' ? message.trim() : '';
  if (!innovationId || !contactMessage) {
    throw ApiError.badRequest('innovationId and message are required');
  }

  const innovation = await Innovation.findById(innovationId).populate('owner', 'fullName email phone whatsapp');
  if (!innovation || innovation.status !== 'published' || !innovation.isActive) {
    throw ApiError.notFound('Innovation not found');
  }
  if (innovation.owner._id.toString() === req.user.id) {
    throw ApiError.badRequest('Cannot request collaboration on your own innovation');
  }

  const ownerSettings = await UserSettings.findOne({ user: innovation.owner._id });
  if (ownerSettings && ownerSettings.allowCollaborationRequests === false) {
    throw ApiError.forbidden('This innovator is not accepting collaboration requests');
  }

  const existing = await CollaborationRequest.findOne({
    innovation: innovation._id,
    fromUser: req.user.id,
    toUser: innovation.owner._id,
    status: 'pending',
  });
  if (existing) throw ApiError.conflict('You already have a pending request on this innovation');

  const requester = await User.findById(req.user.id);

  const doc = await CollaborationRequest.create({
    innovation: innovation._id,
    fromUser: requester._id,
    toUser: innovation.owner._id,
    message: contactMessage,
  });

  const link = `${env.APP_URL}/innovations/${innovation._id}`;

  notificationService.notify(innovation.owner._id, {
    type: 'collaboration',
    title: 'New collaboration request',
    body: `${requester.fullName}: ${doc.message}`,
    link,
    meta: { collaborationId: doc._id.toString(), innovationId: innovation._id.toString() },
  }).catch((e) => logger.warn('notify collab failed', { err: e.message }));

  emailService.sendCollaborationRequestEmail({
    owner: innovation.owner,
    requester,
    innovation,
    message: doc.message,
    link,
  }).catch((e) => logger.warn('collab email failed', { err: e.message }));

  smsService.sendCollaborationRequestSMS({ owner: innovation.owner, innovation })
    .catch((e) => logger.warn('collab sms failed', { err: e.message }));

  return apiResponse.success(res, doc, undefined, 201);
});

const inbox = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { toUser: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    CollaborationRequest.find(filter)
      .populate('fromUser', 'fullName profession avatarUrl email')
      .populate('innovation', 'title images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    CollaborationRequest.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const sent = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { fromUser: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    CollaborationRequest.find(filter)
      .populate('toUser', 'fullName profession avatarUrl')
      .populate('innovation', 'title images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    CollaborationRequest.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getOne = asyncHandler(async (req, res) => {
  const doc = await CollaborationRequest.findById(req.params.id)
    .populate('fromUser', 'fullName profession avatarUrl email')
    .populate('toUser', 'fullName profession avatarUrl email')
    .populate('innovation', 'title images');
  if (!doc) throw ApiError.notFound('Request not found');

  const isParticipant =
    doc.fromUser._id.toString() === req.user.id ||
    doc.toUser._id.toString() === req.user.id;
  if (!isParticipant) throw ApiError.forbidden();

  return apiResponse.success(res, doc);
});

const respond = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!['accepted', 'declined'].includes(status)) {
    throw ApiError.badRequest('status must be accepted or declined');
  }

  const doc = await CollaborationRequest.findById(req.params.id)
    .populate('fromUser', 'fullName email phone whatsapp')
    .populate('toUser', 'fullName email phone whatsapp')
    .populate('innovation', 'title');

  if (!doc) throw ApiError.notFound('Request not found');
  if (doc.toUser._id.toString() !== req.user.id) throw ApiError.forbidden();
  if (doc.status !== 'pending') throw ApiError.badRequest('Request already responded');

  doc.status = status;
  doc.respondedAt = new Date();
  await doc.save();

  const link = `${env.APP_URL}/innovations/${doc.innovation._id}`;

  if (status === 'accepted') {
    const ids = [doc.fromUser._id.toString(), doc.toUser._id.toString()].sort();
    const pairKey = ids.join(':');
    let conv = await Conversation.findOne({ pairKey });
    if (!conv) {
      conv = await Conversation.create({
        participants: [doc.fromUser._id, doc.toUser._id],
        innovation: doc.innovation._id,
        subject: doc.innovation.title,
        startedBy: doc.toUser._id,
        status: 'active',
      });
    }

    notificationService.notify(doc.fromUser._id, {
      type: 'collaboration',
      title: 'Collaboration accepted',
      body: `${doc.toUser.fullName} accepted your request on "${doc.innovation.title}"`,
      link: `/portal/conversations/${conv._id}`,
      meta: { collaborationId: doc._id.toString(), conversationId: conv._id.toString() },
    }).catch((e) => logger.warn('notify accept failed', { err: e.message }));

    emailService.sendCollaborationAcceptedEmail({
      requester: doc.fromUser,
      owner: doc.toUser,
      innovation: doc.innovation,
      link: `/portal/conversations/${conv._id}`,
    }).catch((e) => logger.warn('collab accepted email failed', { err: e.message }));

    smsService.sendCollaborationAcceptedSMS({ requester: doc.fromUser, innovation: doc.innovation })
      .catch((e) => logger.warn('collab accepted sms failed', { err: e.message }));
  } else {
    notificationService.notify(doc.fromUser._id, {
      type: 'collaboration',
      title: 'Collaboration declined',
      body: `Your request on "${doc.innovation.title}" was declined`,
      link,
    }).catch((e) => logger.warn('notify decline failed', { err: e.message }));

    emailService.sendCollaborationDeclinedEmail({
      requester: doc.fromUser,
      innovation: doc.innovation,
    }).catch((e) => logger.warn('collab declined email failed', { err: e.message }));
  }

  return apiResponse.success(res, doc);
});

module.exports = { create, inbox, sent, getOne, respond };