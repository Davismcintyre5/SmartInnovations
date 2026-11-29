const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Comment = require('../../models/Comment');
const Innovation = require('../../models/Innovation');
const Idea = require('../../models/Idea');
const User = require('../../models/User');
const notificationService = require('../../services/notificationService');
const emailService = require('../../services/emailService');
const env = require('../../config/env');
const logger = require('../../utils/logger');

async function resolveTarget(targetType, targetId) {
  if (targetType === 'innovation') {
    const doc = await Innovation.findById(targetId).populate('owner', 'fullName email');
    if (!doc || doc.status !== 'published') throw ApiError.notFound('Innovation not found');
    return { owner: doc.owner, title: doc.title, link: `${env.APP_URL}/innovations/${doc._id}` };
  }
  if (targetType === 'idea') {
    const doc = await Idea.findById(targetId).populate('author', 'fullName email');
    if (!doc || doc.status !== 'published') throw ApiError.notFound('Idea not found');
    return { owner: doc.author, title: doc.title, link: `${env.APP_URL}/ideas/${doc._id}` };
  }
  throw ApiError.badRequest('targetType must be innovation or idea');
}

const create = asyncHandler(async (req, res) => {
  const { targetType, targetId, body, parentComment } = req.body || {};
  if (!targetType || !targetId || !body) {
    throw ApiError.badRequest('targetType, targetId and body are required');
  }
  if (body.length > 1000) throw ApiError.badRequest('Comment too long');

  const target = await resolveTarget(targetType, targetId);

  const doc = await Comment.create({
    author: req.user.id,
    targetType,
    targetId,
    body: String(body).trim(),
    parentComment: parentComment || null,
  });

  const commenter = await User.findById(req.user.id).select('fullName');

  if (target.owner._id.toString() !== req.user.id) {
    notificationService.notify(target.owner._id, {
      type: 'comment',
      title: 'New comment',
      body: `${commenter.fullName} commented on "${target.title}"`,
      link: target.link,
      meta: { commentId: doc._id.toString() },
    }).catch((e) => logger.warn('notify comment failed', { err: e.message }));

    emailService.sendCommentNotificationEmail({
      owner: target.owner,
      commenter,
      targetTitle: target.title,
      comment: doc.body,
      link: target.link,
    }).catch((e) => logger.warn('comment email failed', { err: e.message }));
  }

  return apiResponse.success(res, doc, undefined, 201);
});

const update = asyncHandler(async (req, res) => {
  const { body } = req.body || {};
  if (!body) throw ApiError.badRequest('body is required');

  const doc = await Comment.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Comment not found');
  if (doc.author.toString() !== req.user.id) throw ApiError.forbidden();
  if (doc.status !== 'visible') throw ApiError.forbidden('Comment is not editable');

  doc.body = String(body).trim();
  await doc.save();
  return apiResponse.success(res, doc);
});

const remove = asyncHandler(async (req, res) => {
  const doc = await Comment.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Comment not found');
  if (doc.author.toString() !== req.user.id) throw ApiError.forbidden();

  doc.status = 'deleted';
  await doc.save();
  return apiResponse.success(res, { deleted: true });
});

module.exports = { create, update, remove };