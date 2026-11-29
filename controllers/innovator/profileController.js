const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const User = require('../../models/User');
const UserSettings = require('../../models/UserSettings');
const Innovation = require('../../models/Innovation');
const Idea = require('../../models/Idea');
const CollaborationRequest = require('../../models/CollaborationRequest');
const pick = require('../../utils/pick');
const cloudinaryService = require('../../services/cloudinaryService');

const EDITABLE = [
  'fullName', 'location', 'phone', 'whatsapp', 'profession',
  'field', 'bio', 'skills', 'linkedinUrl', 'portfolioUrl',
];

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('field', 'name slug');
  if (!user) throw ApiError.notFound('User not found');
  const settings = await UserSettings.findOne({ user: user._id });
  return apiResponse.success(res, { user, settings });
});

const updateMe = asyncHandler(async (req, res) => {
  const incoming = pick(req.body || {}, EDITABLE);
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');
  Object.assign(user, incoming);
  await user.save();
  return apiResponse.success(res, user);
});

const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) throw ApiError.badRequest('No file uploaded');
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');

  if (user.avatarPublicId) {
    await cloudinaryService.deleteOne(user.avatarPublicId);
  }

  const uploaded = await cloudinaryService.uploadOne(req.file, `rvnp/avatars/${user._id}`);
  user.avatarUrl = uploaded.url;
  user.avatarPublicId = uploaded.publicId;
  await user.save();

  return apiResponse.success(res, { avatarUrl: user.avatarUrl });
});

const removeAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');

  if (user.avatarPublicId) {
    await cloudinaryService.deleteOne(user.avatarPublicId);
  }
  user.avatarUrl = '';
  user.avatarPublicId = '';
  await user.save();

  return apiResponse.success(res, { removed: true });
});

const getMyStats = asyncHandler(async (req, res) => {
  const ownerId = new mongoose.Types.ObjectId(req.user.id);

  const [
    innovations,
    publishedInnovations,
    ideas,
    publishedIdeas,
    collabInbox,
    collabPending,
    collabSent,
    viewsAgg,
    likesAgg,
    unreadConversations,
  ] = await Promise.all([
    Innovation.countDocuments({ owner: ownerId }),
    Innovation.countDocuments({ owner: ownerId, status: 'published' }),
    Idea.countDocuments({ author: ownerId }),
    Idea.countDocuments({ author: ownerId, status: 'published' }),
    CollaborationRequest.countDocuments({ toUser: ownerId }),
    CollaborationRequest.countDocuments({ toUser: ownerId, status: 'pending' }),
    CollaborationRequest.countDocuments({ fromUser: ownerId }),
    Innovation.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: null, total: { $sum: '$views' } } },
    ]),
    Idea.aggregate([
      { $match: { author: ownerId } },
      { $group: { _id: null, total: { $sum: '$likesCount' } } },
    ]),
    UserSettings.countDocuments({ user: ownerId }),
  ]);

  return apiResponse.success(res, {
    innovations: {
      total: innovations,
      published: publishedInnovations,
      drafts: innovations - publishedInnovations,
    },
    ideas: {
      total: ideas,
      published: publishedIdeas,
    },
    collaboration: {
      inbox: collabInbox,
      pending: collabPending,
      sent: collabSent,
    },
    views: viewsAgg[0] ? viewsAgg[0].total : 0,
    likesReceived: likesAgg[0] ? likesAgg[0].total : 0,
  });
});

module.exports = { getMe, updateMe, uploadAvatar, removeAvatar, getMyStats };