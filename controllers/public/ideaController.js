const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Idea = require('../../models/Idea');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { status: 'published' };
  if (req.query.field) filter.field = req.query.field;
  if (req.query.tag) filter.tags = req.query.tag.toLowerCase();
  if (req.query.q) filter.title = new RegExp(req.query.q, 'i');

  const [items, total] = await Promise.all([
    Idea.find(filter)
      .populate('author', 'fullName profession avatarUrl')
      .populate('field', 'name slug')
      .sort({ likesCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Idea.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getById = asyncHandler(async (req, res) => {
  const doc = await Idea.findOne({ _id: req.params.id, status: 'published' })
    .populate('author', 'fullName profession avatarUrl')
    .populate('field', 'name slug');
  if (!doc) throw ApiError.notFound('Idea not found');
  return apiResponse.success(res, doc);
});

module.exports = { list, getById };