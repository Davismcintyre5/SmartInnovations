const axios = require('axios');
const env = require('./env');
const { mapHdmError } = require('./hdmErrors');
const ApiError = require('../utils/apiError');
const logger = require('../utils/logger');

const client = axios.create({
  baseURL: env.HDM_API_URL,
  timeout: 15000,
  headers: {
    Authorization: `Bearer ${env.HDM_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

function normalizePhone(to) {
  if (!to) return '';
  let digits = String(to).replace(/[^\d]/g, '');
  if (digits.startsWith('0')) digits = '254' + digits.slice(1);
  return digits;
}

async function sendEmail({ to, subject, htmlBody, textBody, replyTo, from, fromName }) {
  if (!to || !subject || !htmlBody) {
    throw ApiError.badRequest('to, subject and htmlBody are required');
  }
  const payload = {
    from: from || env.HDM_FROM_EMAIL,
    fromName: fromName || env.HDM_FROM_NAME,
    to,
    subject,
    htmlBody,
    textBody,
  };
  if (replyTo) payload.replyTo = replyTo;

  try {
    const { data } = await client.post('/emails/send', payload);
    logger.debug('HDM email sent', { messageId: data.messageId });
    return data;
  } catch (err) {
    logger.error('HDM email failed', { err: err.message });
    throw mapHdmError('hdmBridge:email', err);
  }
}

async function sendSMS({ to, content, sender, type }) {
  if (!env.HDM_SMS_ENABLED) return { skipped: true };

  const phone = normalizePhone(to);
  if (!phone || !content) {
    throw ApiError.badRequest('to and content are required');
  }
  if (content.length > 160) {
    throw ApiError.badRequest('SMS content exceeds 160 characters');
  }

  const payload = {
    to: phone,
    content,
    sender: sender || env.HDM_SMS_SENDER,
    type: type || env.HDM_SMS_TYPE,
  };

  try {
    const { data } = await client.post('/sms/send', payload);
    logger.debug('HDM SMS sent', { messageId: data.messageId });
    return data;
  } catch (err) {
    logger.error('HDM SMS failed', { err: err.message });
    throw mapHdmError('hdmBridge:sms', err);
  }
}

async function getEmailStatus(messageId) {
  try {
    const { data } = await client.get(`/emails/status/${messageId}`);
    return data;
  } catch (err) {
    throw mapHdmError('hdmBridge:email-status', err);
  }
}

module.exports = { sendEmail, sendSMS, getEmailStatus };