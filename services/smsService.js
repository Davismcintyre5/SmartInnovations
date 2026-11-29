const hdmBridge = require('../config/hdmBridge');
const smsTemplates = require('../templates/smsTemplates');
const UserSettings = require('../models/UserSettings');
const logger = require('../utils/logger');
const env = require('../config/env');

async function respectsSmsPrefs(userId) {
  const settings = await UserSettings.findOne({ user: userId });
  if (!settings) return true;
  return settings.notifySms !== false;
}

function phoneOf(user) {
  return user.whatsapp || user.phone || '';
}

async function send(to, templatePromise, context) {
  if (!env.HDM_SMS_ENABLED) return { skipped: true };
  const { message } = await templatePromise;
  try {
    const res = await hdmBridge.sendSMS({ to, content: message });
    logger.info('sms sent', { context, messageId: res.messageId });
    return res;
  } catch (err) {
    logger.error('sms failed', { context, err: err.message });
    throw err;
  }
}

async function sendApprovalSMS(user) {
  const to = phoneOf(user);
  if (!to || !(await respectsSmsPrefs(user._id))) return { skipped: true };
  return send(to, smsTemplates.accountApproved(), 'approved');
}

async function sendRejectionSMS(user) {
  const to = phoneOf(user);
  if (!to) return { skipped: true };
  return send(to, smsTemplates.accountRejected(), 'rejected');
}

async function sendCollaborationRequestSMS({ owner, innovation }) {
  const to = phoneOf(owner);
  if (!to || !(await respectsSmsPrefs(owner._id))) return { skipped: true };
  return send(to, smsTemplates.collaborationRequest({ innovation }), 'collabRequest');
}

async function sendCollaborationAcceptedSMS({ requester, innovation }) {
  const to = phoneOf(requester);
  if (!to) return { skipped: true };
  return send(to, smsTemplates.collaborationAccepted({ innovation }), 'collabAccepted');
}

async function sendInnovationPublishedSMS({ owner, innovation }) {
  const to = phoneOf(owner);
  if (!to || !(await respectsSmsPrefs(owner._id))) return { skipped: true };
  return send(to, smsTemplates.innovationPublished({ innovation }), 'innovationPublished');
}

async function sendOtpSMS(phone, code) {
  if (!phone) return { skipped: true };
  return send(phone, smsTemplates.otp(code), 'otp');
}

async function sendRaw({ to, message }) {
  return send(to, smsTemplates.raw(message), 'raw');
}

module.exports = {
  sendApprovalSMS,
  sendRejectionSMS,
  sendCollaborationRequestSMS,
  sendCollaborationAcceptedSMS,
  sendInnovationPublishedSMS,
  sendOtpSMS,
  sendRaw,
};