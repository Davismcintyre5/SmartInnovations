const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Innovation = require('../../models/Innovation');
const { getPagination, buildMeta } = require('../../utils/pagination');
const pick = require('../../utils/pick');
const cloudinaryService = require('../../services/cloudinaryService');
const emailService = require('../../services/emailService');
const smsService = require('../../services/smsService');
const notificationService = require('../../services/notificationService');
const env = require('../../config/env');
const logger = require('../../utils/logger');

const EDITABLE = [
  'title', 'oneLiner', 'field', 'tags', 'problem', 'solution',
  'stage', 'videoUrl', 'collaborationNeeds',
];

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.field) filter.field = req.query.field;
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.q) filter.title = new RegExp(req.query.q, 'i');

  const [items, total] = await Promise.all([
    Innovation.find(filter)
      .populate('owner', 'fullName email profession avatarUrl')
      .populate('field', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Innovation.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getById = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id)
    .populate('owner', 'fullName email profession avatarUrl')
    .populate('field', 'name slug');
  if (!doc) throw ApiError.notFound('Innovation not found');
  return apiResponse.success(res, doc);
});

const update = asyncHandler(async (req, res) => {
  const incoming = pick(req.body || {}, EDITABLE);
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  Object.assign(doc, incoming);
  await doc.save();
  return apiResponse.success(res, doc);
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body || {};
  const allowed = ['pending', 'published', 'rejected', 'inactive'];
  if (!allowed.includes(status)) throw ApiError.badRequest('Invalid status');

  const doc = await Innovation.findById(req.params.id).populate('owner', 'fullName email phone whatsapp');
  if (!doc) throw ApiError.notFound('Innovation not found');

  doc.status = status;
  if (status === 'rejected' && reason) doc.rejectionReason = reason;
  await doc.save();

  const link = `${env.APP_URL}/innovations/${doc._id}`;
  notificationService.notify(doc.owner._id, {
    type: 'status_change',
    title: `Innovation ${status}`,
    body: reason || '',
    link,
  }).catch((e) => logger.warn('notify innovation status failed', { err: e.message }));

  emailService.sendInnovationStatusEmail({
    owner: doc.owner,
    innovation: doc,
    status,
    reason,
    link,
  }).catch((e) => logger.warn('innovation status email failed', { err: e.message }));

  if (status === 'published') {
    smsService.sendInnovationPublishedSMS({ owner: doc.owner, innovation: doc })
      .catch((e) => logger.warn('innovation published sms failed', { err: e.message }));
  }

  return apiResponse.success(res, doc);
});

const feature = asyncHandler(async (req, res) => {
  const { featured } = req.body || {};
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
  doc.featured = Boolean(featured);
  await doc.save();
  return apiResponse.success(res, doc);
});

const uploadImages = asyncHandler(async (req, res) => {
  const doc = await Innovation.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Innovation not found');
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
  const { publicId } = req.params;
  const idx = doc.images.findIndex((i) => i.publicId === publicId);
  if (idx === -1) throw ApiError.notFound('Image not found');

  await cloudinaryService.deleteOne(publicId);
  doc.images.splice(idx, 1);
  await doc.save();
  return apiResponse.success(res, doc);
});

module.exports = { list, getById, update, updateStatus, feature, uploadImages, removeImage };