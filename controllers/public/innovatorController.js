const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const User = require('../../models/User');
const UserSettings = require('../../models/UserSettings');
const Innovation = require('../../models/Innovation');

const getById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw ApiError.notFound('Innovator profile not found');
  }

  const user = await User.findOne({
    _id: req.params.id,
    $or: [{ role: 'innovator' }, { roles: 'innovator' }],
    status: 'active',
    deletedAt: null,
  })
    .select('fullName avatarUrl profession location bio skills linkedinUrl portfolioUrl field phone whatsapp email createdAt')
    .populate('field', 'name slug');
  if (!user) throw ApiError.notFound('Innovator profile not found');

  const settings = await UserSettings.findOne({ user: user._id })
    .select('profileVisibility showContact showEmail allowCollaborationRequests');
  if (
    settings
    && settings.profileVisibility === 'registered_only'
    && (!req.user || req.user.status !== 'active')
  ) {
    throw ApiError.notFound('Innovator profile not found');
  }

  const innovations = await Innovation.find({
    owner: user._id,
    status: 'published',
    isActive: true,
  })
    .select('-pendingRevision')
    .populate('field', 'name slug')
    .sort({ publishedAt: -1, createdAt: -1 });

  const profile = {
    id: user._id.toString(),
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    profession: user.profession,
    location: user.location,
    bio: user.bio,
    skills: user.skills,
    linkedinUrl: user.linkedinUrl,
    portfolioUrl: user.portfolioUrl,
    field: user.field,
    createdAt: user.createdAt,
    allowCollaborationRequests: !settings || settings.allowCollaborationRequests !== false,
    phone: settings && settings.showContact === false ? '' : user.phone,
    whatsapp: settings && settings.showContact === false ? '' : user.whatsapp,
    email: settings && settings.showEmail === true ? user.email : '',
  };

  return apiResponse.success(res, { profile, innovations });
});

module.exports = { getById };
