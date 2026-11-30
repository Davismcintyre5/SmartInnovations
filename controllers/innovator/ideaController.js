const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Idea = require('../../models/Idea');
const UserSettings = require('../../models/UserSettings');
const { getPagination, buildMeta } = require('../../utils/pagination');
const pick = require('../../utils/pick');
const emailService = require('../../services/emailService');
const notificationService = require('../../services/notificationService');
const logger = require('../../utils/logger');

const EDITABLE = ['title', 'description', 'field', 'tags'];

function notifyAdminsOfIdeaSubmission(doc, title) {
  notificationService.notifyAdmins({
    type: 'status_change',
    title,
    body: doc.title,
    link: '/admin/ideas?status=pending',
  }).catch((e) => logger.warn('notify admins of idea submission failed', { err: e.message }));
}

function emailAdminsOfIdeaSubmission(doc, action) {
  emailService.sendAdminReviewSubmissionEmails({
    itemType: 'idea',
    itemTitle: doc.title,
    action,
  }).catch((e) => logger.warn('email admins of idea submission failed', { err: e.message }));
}

function assertAuthor(doc, userId) {
  if (!doc || doc.author.toString() !== userId) throw ApiError.forbidden('Not the author');
}

const listMine = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { author: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Idea.find(filter)
      .populate('field', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Idea.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const create = asyncHandler(async (req, res) => {
  const settings = await UserSettings.findOne({ user: req.user.id });
  const incoming = pick(req.body || {}, EDITABLE);

  if (!incoming.title || !incoming.description) {
    throw ApiError.badRequest('title and description are required');
  }
  if (!incoming.field && settings && settings.defaultField) incoming.field = settings.defaultField;
  if (!incoming.field) throw ApiError.badRequest('field is required');

  const doc = await Idea.create({ ...incoming, author: req.user.id, status: 'pending' });
  notifyAdminsOfIdeaSubmission(doc, 'Idea submitted for review');
  emailAdminsOfIdeaSubmission(doc, 'submitted');
  return apiResponse.success(res, doc, undefined, 201);
});

const getOwn = asyncHandler(async (req, res) => {
  const doc = await Idea.findById(req.params.id).populate('field', 'name slug');
  if (!doc) throw ApiError.notFound('Idea not found');
  assertAuthor(doc, req.user.id);
  return apiResponse.success(res, doc);
});

const update = asyncHandler(async (req, res) => {
  const doc = await Idea.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Idea not found');
  assertAuthor(doc, req.user.id);

  if (!['pending', 'rejected'].includes(doc.status)) {
    throw ApiError.forbidden('Only pending or rejected ideas can be edited');
  }

  const wasRejected = doc.status === 'rejected';
  Object.assign(doc, pick(req.body || {}, EDITABLE));
  if (wasRejected) doc.status = 'pending';
  await doc.save();
  notifyAdminsOfIdeaSubmission(
    doc,
    wasRejected ? 'Idea resubmitted for review' : 'Idea updated for review'
  );
  emailAdminsOfIdeaSubmission(doc, wasRejected ? 'resubmitted' : 'updated');
  return apiResponse.success(res, doc);
});

const deleteOwn = asyncHandler(async (req, res) => {
  const doc = await Idea.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Idea not found');
  assertAuthor(doc, req.user.id);

  if (doc.status !== 'pending') {
    throw ApiError.forbidden('Only pending ideas can be deleted');
  }
  await Idea.findByIdAndDelete(doc._id);
  return apiResponse.success(res, { deleted: true });
});

const like = asyncHandler(async (req, res) => {
  const doc = await Idea.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Idea not found');
  if (doc.status !== 'published') throw ApiError.forbidden('Idea is not published');

  const already = doc.likes.some((id) => id.toString() === req.user.id);
  if (already) return apiResponse.success(res, { likesCount: doc.likesCount, liked: true });

  doc.likes.push(req.user.id);
  doc.likesCount += 1;
  await doc.save();
  return apiResponse.success(res, { likesCount: doc.likesCount, liked: true });
});

const unlike = asyncHandler(async (req, res) => {
  const doc = await Idea.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Idea not found');

  const before = doc.likes.length;
  doc.likes = doc.likes.filter((id) => id.toString() !== req.user.id);
  if (doc.likes.length !== before) doc.likesCount = Math.max(0, doc.likesCount - 1);
  await doc.save();
  return apiResponse.success(res, { likesCount: doc.likesCount, liked: false });
});

module.exports = { listMine, create, getOwn, update, deleteOwn, like, unlike };