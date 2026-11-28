const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const Notification = require('../../models/Notification');
const { getPagination, buildMeta } = require('../../utils/pagination');
const notificationService = require('../../services/notificationService');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user.id };
  if (req.query.read === 'true') filter.read = true;
  if (req.query.read === 'false') filter.read = false;

  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
  ]);

  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const markRead = asyncHandler(async (req, res) => {
  const doc = await notificationService.markRead(req.params.id, req.user.id);
  if (!doc) return apiResponse.error(res, 'Notification not found', 404);
  return apiResponse.success(res, doc);
});

const markAllRead = asyncHandler(async (req, res) => {
  const res1 = await notificationService.markAllRead(req.user.id);
  return apiResponse.success(res, { modified: res1.modifiedCount });
});

const unreadCount = asyncHandler(async (req, res) => {
  const count = await notificationService.unreadCount(req.user.id);
  return apiResponse.success(res, { count });
});

module.exports = { list, markRead, markAllRead, unreadCount };