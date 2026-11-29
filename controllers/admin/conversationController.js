const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Conversation = require('../../models/Conversation');
const User = require('../../models/User');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const [items, total] = await Promise.all([
    Conversation.find()
      .populate('participants', 'fullName email role avatarUrl')
      .populate('innovation', 'title')
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Conversation.countDocuments(),
  ]);
  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getOne = asyncHandler(async (req, res) => {
  const doc = await Conversation.findById(req.params.id)
    .populate('participants', 'fullName email role avatarUrl')
    .populate('innovation', 'title');
  if (!doc) throw ApiError.notFound('Conversation not found');
  return apiResponse.success(res, doc);
});

const create = asyncHandler(async (req, res) => {
  const { recipientId, innovationId, subject } = req.body || {};
  if (!recipientId) throw ApiError.badRequest('recipientId is required');
  if (recipientId === req.user.id) throw ApiError.badRequest('Cannot message yourself');

  const recipient = await User.findById(recipientId);
  if (!recipient) throw ApiError.notFound('Recipient not found');

  const ids = [req.user.id, recipientId].sort();
  const pairKey = ids.join(':');

  let conv = await Conversation.findOne({ pairKey });
  if (conv) return apiResponse.success(res, conv);

  conv = await Conversation.create({
    participants: [req.user.id, recipientId],
    innovation: innovationId || null,
    subject: subject || '',
    startedBy: req.user.id,
    status: 'active',
  });

  return apiResponse.success(res, conv, undefined, 201);
});

module.exports = { list, getOne, create };