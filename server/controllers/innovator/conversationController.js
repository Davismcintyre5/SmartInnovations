const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Conversation = require('../../models/Conversation');
const Message = require('../../models/Message');
const User = require('../../models/User');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {
    participants: req.user.id,
    hiddenFor: { $ne: req.user.id },
    status: 'active',
  };

  const [items, total] = await Promise.all([
    Conversation.find(filter)
      .populate('participants', 'fullName profession avatarUrl email role')
      .populate('innovation', 'title')
      .populate('lastMessage', 'body createdAt sender')
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Conversation.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getOrCreate = asyncHandler(async (req, res) => {
  const { recipientId, innovationId, subject } = req.body || {};
  if (!recipientId) throw ApiError.badRequest('recipientId is required');
  if (recipientId === req.user.id) throw ApiError.badRequest('Cannot message yourself');

  const recipient = await User.findById(recipientId);
  if (!recipient || recipient.status !== 'active') throw ApiError.notFound('Recipient not found');

  const ids = [req.user.id, recipientId].sort();
  const pairKey = ids.join(':');

  let conv = await Conversation.findOne({ pairKey });
  if (conv) {
    if (conv.hiddenFor.some((id) => id.toString() === req.user.id)) {
      conv.hiddenFor = conv.hiddenFor.filter((id) => id.toString() !== req.user.id);
      await conv.save();
    }
    return apiResponse.success(res, conv);
  }

  conv = await Conversation.create({
    participants: [req.user.id, recipientId],
    innovation: innovationId || null,
    subject: subject || '',
    startedBy: req.user.id,
    status: 'active',
  });

  return apiResponse.success(res, conv, undefined, 201);
});

const getOne = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.id)
    .populate('participants', 'fullName profession avatarUrl email role')
    .populate('innovation', 'title');
  if (!conv) throw ApiError.notFound('Conversation not found');
  if (!conv.participants.some((p) => p._id.toString() === req.user.id)) {
    throw ApiError.forbidden();
  }

  const { page, limit, skip } = getPagination(req.query);
  const [messages, total] = await Promise.all([
    Message.find({ conversation: conv._id, deletedAt: null })
      .populate('sender', 'fullName avatarUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Message.countDocuments({ conversation: conv._id, deletedAt: null }),
  ]);

  return apiResponse.success(
    res,
    { conversation: conv, messages: messages.reverse() },
    buildMeta(total, page, limit)
  );
});

const archive = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv) throw ApiError.notFound('Conversation not found');
  if (!conv.participants.some((p) => p.toString() === req.user.id)) {
    throw ApiError.forbidden();
  }

  if (!conv.hiddenFor.some((id) => id.toString() === req.user.id)) {
    conv.hiddenFor.push(req.user.id);
    await conv.save();
  }
  return apiResponse.success(res, { archived: true });
});

const remove = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.id);
  if (!conv) throw ApiError.notFound('Conversation not found');
  if (!conv.participants.some((p) => p.toString() === req.user.id)) {
    throw ApiError.forbidden();
  }

  if (!conv.hiddenFor.some((id) => id.toString() === req.user.id)) {
    conv.hiddenFor.push(req.user.id);
    await conv.save();
  }
  return apiResponse.success(res, { deleted: true });
});

module.exports = { list, getOrCreate, getOne, archive, remove };