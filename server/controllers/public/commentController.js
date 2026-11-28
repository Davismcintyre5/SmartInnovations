const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Comment = require('../../models/Comment');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = asyncHandler(async (req, res) => {
  const { targetType, targetId } = req.query;
  if (!targetType || !targetId) {
    throw ApiError.badRequest('targetType and targetId are required');
  }
  if (!['innovation', 'idea'].includes(targetType)) {
    throw ApiError.badRequest('targetType must be innovation or idea');
  }

  const { page, limit, skip } = getPagination(req.query);
  const filter = { targetType, targetId, status: 'visible' };

  const [items, total] = await Promise.all([
    Comment.find(filter)
      .populate('author', 'fullName profession avatarUrl')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit),
    Comment.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

module.exports = { list };