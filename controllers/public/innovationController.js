const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Innovation = require('../../models/Innovation');
const UserSettings = require('../../models/UserSettings');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { status: 'published', isActive: true };
  if (req.query.field) filter.field = req.query.field;
  if (req.query.stage) filter.stage = req.query.stage;
  if (req.query.tag) filter.tags = req.query.tag.toLowerCase();
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.q) filter.$text = { $search: req.query.q };

  const [items, total] = await Promise.all([
    Innovation.find(filter)
      .select('-pendingRevision')
      .populate('owner', 'fullName profession avatarUrl location')
      .populate('field', 'name slug')
      .sort({ featured: -1, publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Innovation.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getById = asyncHandler(async (req, res) => {
  const doc = await Innovation.findOne({
    _id: req.params.id,
    status: 'published',
    isActive: true,
  })
    .select('-pendingRevision')
    .populate('owner', 'fullName profession avatarUrl location')
    .populate('field', 'name slug');

  if (!doc) throw ApiError.notFound('Innovation not found');

  const updated = await Innovation.findByIdAndUpdate(
    doc._id,
    { $inc: { views: 1 } },
    { new: true, select: 'views' }
  );
  const ownerSettings = await UserSettings.findOne({ user: doc.owner._id })
    .select('allowCollaborationRequests');

  const payload = doc.toJSON();
  payload.views = updated ? updated.views : doc.views;
  payload.owner.allowCollaborationRequests = !ownerSettings
    || ownerSettings.allowCollaborationRequests !== false;

  return apiResponse.success(res, payload);
});

module.exports = { list, getById };