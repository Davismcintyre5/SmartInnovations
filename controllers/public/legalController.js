const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const LegalDocument = require('../../models/LegalDocument');

const list = asyncHandler(async (req, res) => {
  const items = await LegalDocument.find({ isActive: true })
    .select('slug title summary version lastUpdated')
    .sort({ title: 1 });
  return apiResponse.success(res, items);
});

const getBySlug = asyncHandler(async (req, res) => {
  const doc = await LegalDocument.findOne({ slug: req.params.slug, isActive: true });
  if (!doc) throw ApiError.notFound('Legal document not found');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return apiResponse.success(res, doc);
});

module.exports = { list, getBySlug };