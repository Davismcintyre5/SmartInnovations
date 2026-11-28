const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Idea = require('../../models/Idea');
const { getPagination, buildMeta } = require('../../utils/pagination');
const pick = require('../../utils/pick');
const emailService = require('../../services/emailService');
const notificationService = require('../../services/notificationService');
const env = require('../../config/env');
const logger = require('../../utils/logger');

const EDITABLE = ['title', 'description', 'field', 'tags'];

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.field) filter.field = req.query.field;
  if (req.query.q) filter.title = new RegExp(req.query.q, 'i');

  const [items, total] = await Promise.all([
    Idea.find(filter)
      .populate('author', 'fullName email profession')
      .populate('field', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Idea.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const getById = asyncHandler(async (req, res) => {
  const doc = await Idea.findById(req.params.id)
    .populate('author', 'fullName email profession')
    .populate('field', 'name slug');
  if (!doc) throw ApiError.notFound('Idea not found');
  return apiResponse.success(res, doc);
});

const update = asyncHandler(async (req, res) => {
  const incoming = pick(req.body || {}, EDITABLE);
  const doc = await Idea.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Idea not found');
  Object.assign(doc, incoming);
  await doc.save();
  return apiResponse.success(res, doc);
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body || {};
  const allowed = ['pending', 'published', 'rejected', 'inactive'];
  if (!allowed.includes(status)) throw ApiError.badRequest('Invalid status');

  const doc = await Idea.findById(req.params.id).populate('author', 'fullName email');
  if (!doc) throw ApiError.notFound('Idea not found');

  doc.status = status;
  if (status === 'rejected' && reason) doc.rejectionReason = reason;
  await doc.save();

  const link = `${env.APP_URL}/ideas/${doc._id}`;
  notificationService.notify(doc.author._id, {
    type: 'status_change',
    title: `Idea ${status}`,
    body: reason || '',
    link,
  }).catch((e) => logger.warn('notify idea status failed', { err: e.message }));

  emailService.sendIdeaStatusEmail({
    author: doc.author,
    idea: doc,
    status,
    reason,
    link,
  }).catch((e) => logger.warn('idea status email failed', { err: e.message }));

  return apiResponse.success(res, doc);
});

module.exports = { list, getById, update, updateStatus };