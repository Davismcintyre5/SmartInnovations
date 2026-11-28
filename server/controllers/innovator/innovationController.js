const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Innovation = require('../../models/Innovation');
const UserSettings = require('../../models/UserSettings');
const { getPagination, buildMeta } = require('../../utils/pagination');
const pick = require('../../utils/pick');
const cloudinaryService = require('../../services/cloudinaryService');
const aiService = require('../../services/aiService');

const EDITABLE = [
  'title', 'oneLiner', 'field', 'tags', 'problem', 'solution',
  'stage', 'videoUrl', 'collaborationNeeds',
];

function assertOwner(doc, userId) {
  if (!doc || doc.owner.toString() !== userId) {
    throw ApiError.forbidden('Not the owner');
  }
}

const listMine = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { owner: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Innovation.find(filter)
      .populate('field', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Innovation.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const create = asyncHandler(async (req, res) => {
  const settings = await UserSettings.findOne({ user: req.user.id });
  const incoming = pick(req.body || {}, EDITABLE);

  if (!incoming.title || !incoming.oneLiner || !incoming.stage) {
    throw ApiError.badRequest('title, oneLiner and stage are required');
  }
  if (!incoming.field && settings && settings.defaultField) {
    incoming.field = settings.defaultField;
  }
  if (!incoming.field) throw ApiError.badRequest('field is required');

  const doc = await Innovation.create({
    ...incoming,
    owner: req.user.id,
    status: 'draft',
  });

  return apiResponse.success(res, doc, undefined, 201);
});

const getOwn = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id).populate('field', 'name slug');
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);
  return apiResponse.success(res, doc);
});

const update = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  const incoming = pick(req.body || {}, EDITABLE);
  Object.assign(doc, incoming);

  if (doc.status === 'published') {
    doc.status = 'pending';
  }
  await doc.save();
  return apiResponse.success(res, doc);
});

const deleteOwn = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  if (doc.status !== 'draft') {
    throw ApiError.forbidden('Only drafts can be deleted; published innovations must be hidden by an admin');
  }

  if (doc.images && doc.images.length) {
    await cloudinaryService.deleteMany(doc.images.map((i) => i.publicId));
  }
  await Innovation.findByIdAndDelete(doc._id);
  return apiResponse.success(res, { deleted: true });
});

const submitForReview = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  if (doc.status !== 'draft') throw ApiError.badRequest('Only drafts can be submitted');
  if (!doc.images || doc.images.length === 0) {
    throw ApiError.badRequest('At least one image is required');
  }

  doc.status = 'pending';
  await doc.save();
  return apiResponse.success(res, doc);
});

const uploadImages = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);
  if (!req.files || req.files.length === 0) throw ApiError.badRequest('No files uploaded');

  const uploaded = await cloudinaryService.uploadMany(
    req.files,
    `rvnp/innovations/${doc._id}`,
    doc.images.length
  );
  doc.images.push(...uploaded);
  await doc.save();
  return apiResponse.success(res, doc);
});

const removeImage = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  const idx = doc.images.findIndex((i) => i.publicId === req.params.publicId);
  if (idx === -1) throw ApiError.notFound('Image not found');

  await cloudinaryService.deleteOne(req.params.publicId);
  doc.images.splice(idx, 1);
  await doc.save();
  return apiResponse.success(res, doc);
});

const reorderImages = asyncHandler(async (req, res) => {
  const { order } = req.body || {};
  if (!Array.isArray(order)) throw ApiError.badRequest('order must be an array of publicIds');

  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  const map = new Map(doc.images.map((i) => [i.publicId, i]));
  const reordered = order.map((pid) => map.get(pid)).filter(Boolean);
  const remaining = doc.images.filter((i) => !order.includes(i.publicId));
  doc.images = [...reordered, ...remaining];
  await doc.save();
  return apiResponse.success(res, doc);
});

const suggestTags = asyncHandler(async (req, res) => {
  const { text } = req.body || {};
  if (!text) throw ApiError.badRequest('text is required');
  const tags = await aiService.generateTags(text);
  return apiResponse.success(res, { tags });
});

module.exports = {
  listMine,
  create,
  getOwn,
  update,
  deleteOwn,
  submitForReview,
  uploadImages,
  removeImage,
  reorderImages,
  suggestTags,
};