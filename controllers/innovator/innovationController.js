const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Innovation = require('../../models/Innovation');
const UserSettings = require('../../models/UserSettings');
const { getPagination, buildMeta } = require('../../utils/pagination');
const pick = require('../../utils/pick');
const cloudinaryService = require('../../services/cloudinaryService');
const aiService = require('../../services/aiService');
const emailService = require('../../services/emailService');
const notificationService = require('../../services/notificationService');
const logger = require('../../utils/logger');

const EDITABLE = [
  'title', 'oneLiner', 'field', 'tags', 'problem', 'solution',
  'stage', 'videoUrl', 'collaborationNeeds',
];

function assertOwner(doc, userId) {
  if (!doc || doc.owner.toString() !== userId) {
    throw ApiError.forbidden('Not the owner');
  }
}

function createRevision(doc) {
  return {
    title: doc.title,
    oneLiner: doc.oneLiner,
    field: doc.field,
    tags: [...doc.tags],
    problem: doc.problem,
    solution: doc.solution,
    stage: doc.stage,
    images: doc.images.map((image) => ({ url: image.url, publicId: image.publicId })),
    videoUrl: doc.videoUrl,
    collaborationNeeds: [...doc.collaborationNeeds],
    status: 'draft',
  };
}

function getEditableTarget(doc) {
  if (doc.status === 'draft' || doc.status === 'rejected') return doc;
  if (doc.status !== 'published') {
    throw ApiError.badRequest('This innovation cannot be edited in its current status');
  }
  if (doc.pendingRevision && doc.pendingRevision.status === 'pending') {
    throw ApiError.conflict('Your update is waiting for review');
  }
  if (!doc.pendingRevision) doc.pendingRevision = createRevision(doc);
  if (doc.pendingRevision.status === 'rejected') {
    doc.pendingRevision.status = 'draft';
  }
  return doc.pendingRevision;
}

const listMine = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { owner: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Innovation.find(filter)
      .populate('field', 'name slug')
      .populate('pendingRevision.field', 'name slug')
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
  const doc = await Innovation.findById(req.params.id)
    .populate('field', 'name slug')
    .populate('pendingRevision.field', 'name slug');
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);
  return apiResponse.success(res, doc);
});

const update = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  const incoming = pick(req.body || {}, EDITABLE);
  Object.assign(getEditableTarget(doc), incoming);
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

  let target;
  if (doc.status === 'published') {
    target = doc.pendingRevision;
    if (!target || !['draft', 'rejected'].includes(target.status)) {
      throw ApiError.badRequest('There are no editable changes to submit');
    }
  } else if (doc.status === 'draft' || doc.status === 'rejected') {
    target = doc;
  } else {
    throw ApiError.badRequest('This innovation cannot be submitted in its current status');
  }
  if (!target.images || target.images.length === 0) {
    throw ApiError.badRequest('At least one image is required');
  }

  const isRevision = doc.status === 'published';
  if (isRevision) {
    target.status = 'pending';
    target.rejectionReason = '';
    target.submittedAt = new Date();
  } else {
    doc.status = 'pending';
    doc.rejectionReason = '';
  }
  await doc.save();
  notificationService.notifyAdmins({
    type: 'status_change',
    title: isRevision ? 'Innovation update submitted' : 'Innovation submitted for review',
    body: doc.title,
    link: '/admin/innovations?status=pending',
  }).catch((e) => logger.warn('notify admins of innovation submission failed', { err: e.message }));
  emailService.sendAdminReviewSubmissionEmails({
    itemType: 'innovation',
    itemTitle: doc.title,
    action: isRevision ? 'revision' : 'submitted',
  }).catch((e) => logger.warn('email admins of innovation submission failed', { err: e.message }));
  return apiResponse.success(res, doc);
});

const uploadImages = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);
  if (!req.files || req.files.length === 0) throw ApiError.badRequest('No files uploaded');

  const target = getEditableTarget(doc);
  const uploaded = await cloudinaryService.uploadMany(
    req.files,
    `rvnp/innovations/${doc._id}`,
    target.images.length
  );
  target.images.push(...uploaded);
  await doc.save();
  return apiResponse.success(res, doc);
});

const removeImage = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  const target = getEditableTarget(doc);
  const idx = target.images.findIndex((i) => i.publicId === req.params.publicId);
  if (idx === -1) throw ApiError.notFound('Image not found');

  const imageIsPublic = doc.status === 'published'
    && doc.images.some((image) => image.publicId === req.params.publicId);
  if (!imageIsPublic) await cloudinaryService.deleteOne(req.params.publicId);
  target.images.splice(idx, 1);
  await doc.save();
  return apiResponse.success(res, doc);
});

const reorderImages = asyncHandler(async (req, res) => {
  const { order } = req.body || {};
  if (!Array.isArray(order)) throw ApiError.badRequest('order must be an array of publicIds');

  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  assertOwner(doc, req.user.id);

  const target = getEditableTarget(doc);
  const map = new Map(target.images.map((i) => [i.publicId, i]));
  const reordered = order.map((pid) => map.get(pid)).filter(Boolean);
  const remaining = target.images.filter((i) => !order.includes(i.publicId));
  target.images = [...reordered, ...remaining];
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