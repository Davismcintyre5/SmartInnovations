const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const User = require('../../models/User');
const Innovation = require('../../models/Innovation');
const Idea = require('../../models/Idea');
const CollaborationRequest = require('../../models/CollaborationRequest');
const Conversation = require('../../models/Conversation');
const Backup = require('../../models/Backup');

const getStats = asyncHandler(async (req, res) => {
  const [
    usersTotal,
    usersPending,
    usersActive,
    usersInactive,
    innovationsTotal,
    innovationsPending,
    innovationsPublished,
    innovationsDraft,
    ideasTotal,
    ideasPending,
    ideasPublished,
    collabPending,
    conversationsTotal,
    backupsTotal,
    viewsAgg,
    likesAgg,
    topViewed,
    recentUsers,
    recentInnovations,
  ] = await Promise.all([
    User.countDocuments({ deletedAt: null }),
    User.countDocuments({ status: 'pending', deletedAt: null }),
    User.countDocuments({ status: 'active', deletedAt: null }),
    User.countDocuments({ status: 'inactive', deletedAt: null }),
    Innovation.countDocuments(),
    Innovation.countDocuments({
      $or: [
        { status: 'pending' },
        { 'pendingRevision.status': 'pending' },
      ],
    }),
    Innovation.countDocuments({ status: 'published' }),
    Innovation.countDocuments({ status: 'draft' }),
    Idea.countDocuments(),
    Idea.countDocuments({ status: 'pending' }),
    Idea.countDocuments({ status: 'published' }),
    CollaborationRequest.countDocuments({ status: 'pending' }),
    Conversation.countDocuments(),
    Backup.countDocuments(),
    Innovation.aggregate([{ $group: { _id: null, total: { $sum: '$views' } } }]),
    Innovation.aggregate([{ $group: { _id: null, total: { $sum: '$likesCount' } } }]),
    Innovation.find({ status: 'published' })
      .sort({ views: -1 })
      .limit(5)
      .select('title views images slug')
      .populate('owner', 'fullName'),
    User.find({ deletedAt: null }).sort({ createdAt: -1 }).limit(5).select('fullName email role status avatarUrl createdAt'),
    Innovation.find().sort({ createdAt: -1 }).limit(5).select('title status views images createdAt').populate('owner', 'fullName'),
  ]);

  return apiResponse.success(res, {
    users: {
      total: usersTotal,
      pending: usersPending,
      active: usersActive,
      inactive: usersInactive,
    },
    innovations: {
      total: innovationsTotal,
      pending: innovationsPending,
      published: innovationsPublished,
      draft: innovationsDraft,
    },
    ideas: {
      total: ideasTotal,
      pending: ideasPending,
      published: ideasPublished,
    },
    collaborationPending: collabPending,
    conversations: conversationsTotal,
    backups: backupsTotal,
    views: {
      total: viewsAgg[0] ? viewsAgg[0].total : 0,
      topViewed,
    },
    likesReceived: likesAgg[0] ? likesAgg[0].total : 0,
    recent: {
      users: recentUsers,
      innovations: recentInnovations,
    },
  });
});

module.exports = { getStats };