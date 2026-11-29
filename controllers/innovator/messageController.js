const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Conversation = require('../../models/Conversation');
const Message = require('../../models/Message');
const notificationService = require('../../services/notificationService');
const { notifyUser } = require('../../config/socket');
const logger = require('../../utils/logger');

const send = asyncHandler(async (req, res) => {
  const { body } = req.body || {};
  if (!body || !body.trim()) throw ApiError.badRequest('body is required');
  if (body.length > 2000) throw ApiError.badRequest('Message too long');

  const conv = await Conversation.findById(req.params.id);
  if (!conv) throw ApiError.notFound('Conversation not found');
  if (!conv.participants.some((p) => p.toString() === req.user.id)) {
    throw ApiError.forbidden('Not a participant');
  }
  if (conv.status === 'blocked') throw ApiError.forbidden('Conversation blocked');

  const msg = await Message.create({
    conversation: conv._id,
    sender: req.user.id,
    body: body.trim(),
  });

  conv.lastMessage = msg._id;
  conv.lastMessageAt = new Date();

  const recipient = conv.participants.find((p) => p.toString() !== req.user.id);
  if (recipient) {
    const key = recipient.toString();
    const current = (conv.unreadCounts && conv.unreadCounts.get(key)) || 0;
    conv.unreadCounts.set(key, current + 1);
  }
  await conv.save();

  if (recipient) {
    const io = global.__io;
    if (io) notifyUser(io, recipient.toString(), 'message:new', msg.toJSON());

    notificationService.notify(recipient, {
      type: 'message',
      title: 'New message',
      body: body.slice(0, 120),
      link: `/portal/conversations/${conv._id}`,
      meta: { conversationId: conv._id.toString(), senderId: req.user.id },
    }).catch((e) => logger.warn('notify message failed', { err: e.message }));
  }

  return apiResponse.success(res, msg, undefined, 201);
});

const markRead = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv) throw ApiError.notFound('Conversation not found');
  if (!conv.participants.some((p) => p.toString() === req.user.id)) {
    throw ApiError.forbidden();
  }

  await Message.updateMany(
    { conversation: conv._id, sender: { $ne: req.user.id }, readAt: null },
    { readAt: new Date() }
  );

  conv.unreadCounts.set(req.user.id, 0);
  await conv.save();

  return apiResponse.success(res, { marked: true });
});

module.exports = { send, markRead };