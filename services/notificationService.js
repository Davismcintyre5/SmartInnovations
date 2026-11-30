const Notification = require('../models/Notification');
const User = require('../models/User');
const { notifyUser } = require('../config/socket');
const logger = require('../utils/logger');
const { roleQuery } = require('../utils/userRoles');

function io() {
  return global.__io || null;
}

async function notify(userId, payload) {
  const doc = await Notification.create({
    user: userId,
    type: payload.type,
    title: payload.title || '',
    body: payload.body || '',
    link: payload.link || '',
    meta: payload.meta || {},
  });

  const socket = io();
  if (socket) notifyUser(socket, userId, 'notification', doc.toJSON());

  return doc;
}

async function notifyAdmins(payload) {
  const admins = await User.find({ ...roleQuery('admin'), status: 'active' }).select('_id');
  const results = [];
  for (const admin of admins) {
    try {
      const doc = await notify(admin._id, payload);
      results.push({ admin: admin._id, id: doc._id });
    } catch (err) {
      logger.error('notifyAdmins failed', { admin: admin._id.toString(), err: err.message });
    }
  }
  return results;
}

async function markRead(notificationId, userId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { read: true, readAt: new Date() },
    { new: true }
  );
}

async function markAllRead(userId) {
  return Notification.updateMany(
    { user: userId, read: false },
    { read: true, readAt: new Date() }
  );
}

async function unreadCount(userId) {
  return Notification.countDocuments({ user: userId, read: false });
}

module.exports = { notify, notifyAdmins, markRead, markAllRead, unreadCount };