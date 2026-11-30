const hdmBridge = require('../config/hdmBridge');
const emailTemplates = require('../templates/emailTemplates');
const UserSettings = require('../models/UserSettings');
const User = require('../models/User');
const logger = require('../utils/logger');
const { roleQuery } = require('../utils/userRoles');
const env = require('../config/env');
const { getSiteContext } = require('../utils/siteContext');

async function respectsEmailPrefs(userId) {
  const settings = await UserSettings.findOne({ user: userId });
  if (!settings) return true;
  return settings.notifyEmail !== false;
}

async function send(to, templatePromise, context) {
  const tpl = await templatePromise;
  try {
    const res = await hdmBridge.sendEmail({
      to,
      subject: tpl.subject,
      htmlBody: tpl.html,
      textBody: tpl.text,
    });
    logger.info('email sent', { context, messageId: res.messageId });
    return res;
  } catch (err) {
    logger.error('email failed', { context, err: err.message });
    throw err;
  }
}

async function sendPendingApprovalEmail(user) {
  return send(user.email, emailTemplates.pendingApproval(user), 'pendingApproval');
}

async function sendNewRegistrationAdminEmails(newUser) {
  const admins = await User.find({ ...roleQuery('admin'), status: 'active' }).select('fullName email');
  const results = [];
  for (const admin of admins) {
    try {
      const res = await send(
        admin.email,
        emailTemplates.newRegistrationAdmin(admin, newUser),
        `adminRegistration:${admin._id}`
      );
      results.push({ admin: admin._id, messageId: res.messageId });
    } catch (err) {
      results.push({ admin: admin._id, error: err.message });
    }
  }
  return results;
}

async function sendAdminReviewSubmissionEmails({ itemType, itemTitle, action }) {
  const admins = await User.find({ ...roleQuery('admin'), status: 'active' }).select('fullName email');
  const results = [];
  for (const admin of admins) {
    try {
      const res = await send(
        admin.email,
        emailTemplates.adminReviewSubmission({ admin, itemType, itemTitle, action }),
        `adminReview:${itemType}:${admin._id}`
      );
      results.push({ admin: admin._id, messageId: res.messageId });
    } catch (err) {
      results.push({ admin: admin._id, error: err.message });
    }
  }
  return results;
}

async function sendApprovalEmail(user) {
  if (!(await respectsEmailPrefs(user._id))) return { skipped: true };
  return send(user.email, emailTemplates.accountApproved(user), 'approved');
}

async function sendRejectionEmail(user, reason) {
  return send(user.email, emailTemplates.accountRejected(user, reason), 'rejected');
}

async function sendInactiveEmail(user) {
  return send(user.email, emailTemplates.accountInactive(user), 'inactive');
}

async function sendPasswordChangedEmail(user) {
  return send(user.email, emailTemplates.passwordChanged(user), 'passwordChanged');
}

async function sendPasswordResetEmail(user, resetUrl) {
  const ttl = Number(process.env.PASSWORD_RESET_TTL_MINUTES || 60);
  return send(user.email, emailTemplates.passwordResetLink(user, resetUrl, ttl), 'passwordReset');
}

async function sendVerifyEmail(user, verifyUrl) {
  const ttl = Number(process.env.EMAIL_VERIFICATION_TTL_HOURS || 24);
  return send(user.email, emailTemplates.verifyEmailLink(user, verifyUrl, ttl), 'verifyEmail');
}

async function sendCollaborationRequestEmail({ owner, requester, innovation, message, link }) {
  if (!(await respectsEmailPrefs(owner._id))) return { skipped: true };
  return send(
    owner.email,
    emailTemplates.collaborationRequest({ owner, requester, innovation, message, link }),
    'collabRequest'
  );
}

async function sendPublicCollaborationRequestEmail({ owner, requester, innovation, message, link }) {
  return send(
    owner.email,
    emailTemplates.collaborationRequest({ owner, requester, innovation, message, link }),
    'publicCollabRequest'
  );
}

async function sendCollaborationAcceptedEmail({ requester, owner, innovation, link }) {
  return send(
    requester.email,
    emailTemplates.collaborationAccepted({ requester, owner, innovation, link }),
    'collabAccepted'
  );
}

async function sendCollaborationDeclinedEmail({ requester, innovation }) {
  return send(
    requester.email,
    emailTemplates.collaborationDeclined({ requester, innovation }),
    'collabDeclined'
  );
}

async function sendCommentNotificationEmail({ owner, commenter, targetTitle, comment, link }) {
  if (!(await respectsEmailPrefs(owner._id))) return { skipped: true };
  return send(
    owner.email,
    emailTemplates.commentNotification({ owner, commenter, targetTitle, comment, link }),
    'comment'
  );
}

async function sendInnovationStatusEmail({ owner, innovation, status, reason, link }) {
  return send(
    owner.email,
    emailTemplates.innovationStatus({ owner, innovation, status, reason, link }),
    'innovationStatus'
  );
}

async function sendInnovationRevisionStatusEmail({ owner, innovation, status, reason, link }) {
  return send(
    owner.email,
    emailTemplates.innovationRevisionStatus({ owner, innovation, status, reason, link }),
    'innovationRevisionStatus'
  );
}

async function sendIdeaStatusEmail({ author, idea, status, reason, link }) {
  return send(
    author.email,
    emailTemplates.ideaStatus({ author, idea, status, reason, link }),
    'ideaStatus'
  );
}

async function sendAdminWelcome(user, plainPassword) {
  const ctxUrl = `${env.ADMIN_URL}/login`;
  const ctx = await getSiteContext();
  const bodyHtml = `
    <p>Hi ${user.fullName},</p>
    <p>An administrator account has been created for you on the ${emailTemplates.escapeHtml(ctx.siteName)}.</p>
    <p><strong>Email:</strong> ${user.email}<br/>
    <strong>Temporary password:</strong> ${plainPassword}</p>
    <p>Please sign in and change your password right away.</p>
  `;
  const tpl = await emailTemplates.raw({
    subject: `[${ctx.siteName}] Your admin account`,
    title: 'Admin account created',
    bodyHtml,
    ctaText: 'Admin sign in',
    ctaUrl: ctxUrl,
  });
  return send(user.email, Promise.resolve(tpl), 'adminWelcome');
}

async function sendRaw({ to, subject, bodyHtml, text, title, ctaText, ctaUrl }) {
  const tpl = await emailTemplates.raw({ subject, bodyHtml, text, title, ctaText, ctaUrl });
  return send(to, Promise.resolve(tpl), 'raw');
}

module.exports = {
  sendPendingApprovalEmail,
  sendNewRegistrationAdminEmails,
  sendAdminReviewSubmissionEmails,
  sendApprovalEmail,
  sendRejectionEmail,
  sendInactiveEmail,
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
  sendVerifyEmail,
  sendCollaborationRequestEmail,
  sendPublicCollaborationRequestEmail,
  sendCollaborationAcceptedEmail,
  sendCollaborationDeclinedEmail,
  sendCommentNotificationEmail,
  sendInnovationStatusEmail,
  sendInnovationRevisionStatusEmail,
  sendIdeaStatusEmail,
  sendAdminWelcome,
  sendRaw,
};