const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const LegalDocument = require('../../models/LegalDocument');
const slugify = require('../../utils/slugify');

const list = asyncHandler(async (req, res) => {
  const items = await LegalDocument.find().sort({ createdAt: -1 });
  return apiResponse.success(res, items);
});

const create = asyncHandler(async (req, res) => {
  const { slug, title, summary, sections, version, effectiveDate } = req.body || {};
  if (!slug || !title) throw ApiError.badRequest('slug and title are required');
  if (!Array.isArray(sections) || sections.length === 0) {
    throw ApiError.badRequest('sections must be a non-empty array');
  }

  const cleanSlug = slugify(slug);
  const exists = await LegalDocument.findOne({ slug: cleanSlug });
  if (exists) throw ApiError.conflict('Legal document with that slug already exists');

  const doc = await LegalDocument.create({
    slug: cleanSlug,
    title,
    summary,
    sections,
    version: version || '1.0.0',
    effectiveDate: effectiveDate || null,
    updatedBy: req.user.id,
  });
  return apiResponse.success(res, doc, undefined, 201);
});

const update = asyncHandler(async (req, res) => {
  const doc = await LegalDocument.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Legal document not found');

  const { title, summary, sections, version, effectiveDate, isActive } = req.body || {};
  if (title !== undefined) doc.title = title;
  if (summary !== undefined) doc.summary = summary;
  if (sections !== undefined) doc.sections = sections;
  if (version !== undefined) doc.version = version;
  if (effectiveDate !== undefined) doc.effectiveDate = effectiveDate;
  if (isActive !== undefined) doc.isActive = isActive;
  doc.updatedBy = req.user.id;
  await doc.save();

  return apiResponse.success(res, doc);
});

const remove = asyncHandler(async (req, res) => {
  const doc = await LegalDocument.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Legal document not found');
  doc.isActive = false;
  await doc.save();
  return apiResponse.success(res, doc);
});

const reactivate = asyncHandler(async (req, res) => {
  const doc = await LegalDocument.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Legal document not found');
  doc.isActive = true;
  await doc.save();
  return apiResponse.success(res, doc);
});

module.exports = { list, create, update, remove, reactivate };