const { getSiteContext } = require('../utils/siteContext');

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout({ ctx, title, preheader, bodyHtml, ctaText, ctaUrl, footerNote }) {
  const accent = '#0B6E4F';
  const muted = '#6B7280';
  const border = '#E5E7EB';
  const bg = '#F3F4F6';
  const card = '#FFFFFF';
  const text = '#111827';

  const cta = ctaText && ctaUrl
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0;">
         <tr>
           <td align="center" bgcolor="${accent}" style="border-radius:6px;">
             <a href="${ctaUrl}" target="_blank"
                style="display:inline-block;padding:12px 24px;font-family:Arial,sans-serif;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:6px;">
               ${escapeHtml(ctaText)}
             </a>
           </td>
         </tr>
       </table>`
    : '';

  const preheaderBlock = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${bg};font-family:Arial,Helvetica,sans-serif;color:${text};">
  ${preheaderBlock}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${bg};padding:24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0"
               style="max-width:600px;width:100%;background:${card};border-radius:8px;overflow:hidden;border:1px solid ${border};">
          <tr>
            <td style="background:${accent};padding:20px 32px;">
              <a href="${ctx.appUrl}" style="color:#FFFFFF;font-size:18px;font-weight:700;text-decoration:none;">
                ${escapeHtml(ctx.siteName)}
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 16px 0;font-size:22px;line-height:1.3;color:${text};">${escapeHtml(title)}</h1>
              <div style="font-size:15px;line-height:1.6;color:${text};">
                ${bodyHtml}
              </div>
              ${cta}
              ${footerNote ? `<p style="margin:16px 0 0 0;font-size:13px;color:${muted};">${escapeHtml(footerNote)}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;border-top:1px solid ${border};background:#FAFAFA;">
              <p style="margin:0 0 8px 0;font-size:13px;color:${muted};">
                <strong style="color:${text};">${escapeHtml(ctx.schoolName)}</strong>
              </p>
              <p style="margin:0 0 4px 0;font-size:13px;color:${muted};">
                Support: <a href="mailto:${ctx.supportEmail}" style="color:${accent};text-decoration:none;">${escapeHtml(ctx.supportEmail)}</a>
                ${ctx.supportPhone ? ` · ${escapeHtml(ctx.supportPhone)}` : ''}
              </p>
              ${ctx.schoolAddress ? `<p style="margin:0 0 4px 0;font-size:13px;color:${muted};">${escapeHtml(ctx.schoolAddress)}</p>` : ''}
              <p style="margin:8px 0 0 0;font-size:12px;color:${muted};">
                ${escapeHtml(ctx.footerText)}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function toText(parts) {
  return parts.filter(Boolean).join('\n\n');
}

async function pendingApproval(user) {
  const ctx = await getSiteContext();
  const title = 'Registration received';
  const body = `
    <p>Hi ${escapeHtml(user.fullName)},</p>
    <p>Thanks for registering on <strong>${escapeHtml(ctx.siteName)}</strong>. Your account is
    pending review by an administrator. You'll be notified by email once it's approved.</p>
    <p>If you have questions, contact us at
    <a href="mailto:${ctx.supportEmail}" style="color:#0B6E4F;">${escapeHtml(ctx.supportEmail)}</a>.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Registration received`,
    html: layout({ ctx, title, preheader: 'Your registration is under review', bodyHtml: body }),
    text: toText([
      `Hi ${user.fullName},`,
      `Thanks for registering on ${ctx.siteName}. Your account is pending administrator review.`,
      `Support: ${ctx.supportEmail}`,
    ]),
  };
}

async function newRegistrationAdmin(admin, newUser) {
  const ctx = await getSiteContext();
  const title = 'New innovator awaiting approval';
  const body = `
    <p>Hi ${escapeHtml(admin.fullName)},</p>
    <p>A new innovator has registered and needs review.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0"
           style="margin:12px 0;font-size:14px;">
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280;">Name</td><td>${escapeHtml(newUser.fullName)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280;">Email</td><td>${escapeHtml(newUser.email)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280;">Profession</td><td>${escapeHtml(newUser.profession || 'N/A')}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#6B7280;">Location</td><td>${escapeHtml(newUser.location || 'N/A')}</td></tr>
    </table>
  `;
  return {
    subject: `[${ctx.siteName}] New innovator awaiting approval`,
    html: layout({
      ctx,
      title,
      preheader: `${newUser.fullName} registered`,
      bodyHtml: body,
      ctaText: 'Review pending users',
      ctaUrl: ctx.reviewUsersUrl,
    }),
    text: toText([
      `Hi ${admin.fullName},`,
      `New registration: ${newUser.fullName} <${newUser.email}> (${newUser.profession || 'N/A'}).`,
      `Review: ${ctx.reviewUsersUrl}`,
    ]),
  };
}

async function adminReviewSubmission({ admin, itemType, itemTitle, action }) {
  const ctx = await getSiteContext();
  const isInnovation = itemType === 'innovation';
  const itemLabel = isInnovation ? 'innovation' : 'idea';
  const itemLabelTitleCase = isInnovation ? 'Innovation' : 'Idea';
  const actionLabels = {
    submitted: `${itemLabelTitleCase} submitted for review`,
    updated: `${itemLabelTitleCase} updated and awaiting review`,
    resubmitted: `${itemLabelTitleCase} resubmitted for review`,
    revision: 'Innovation update submitted for review',
  };
  const title = actionLabels[action];
  if (!title) throw new Error('Unsupported admin review notification action');

  const reviewUrl = isInnovation ? ctx.reviewInnovationsUrl : ctx.reviewIdeasUrl;
  const actionDescription = action === 'updated'
    ? 'updated'
    : action === 'resubmitted'
      ? 'resubmitted'
      : 'submitted';
  const body = `
    <p>Hi ${escapeHtml(admin.fullName)},</p>
    <p>An ${escapeHtml(itemLabel)} titled <strong>${escapeHtml(itemTitle)}</strong>
    was ${escapeHtml(actionDescription)} and is awaiting review.</p>
  `;
  return {
    subject: `[${ctx.siteName}] ${title}`,
    html: layout({
      ctx,
      title,
      bodyHtml: body,
      ctaText: `Review ${isInnovation ? 'innovations' : 'ideas'}`,
      ctaUrl: reviewUrl,
    }),
    text: toText([
      `Hi ${admin.fullName},`,
      `An ${itemLabel} titled "${itemTitle}" is awaiting review.`,
      `Review: ${reviewUrl}`,
    ]),
  };
}

async function accountApproved(user) {
  const ctx = await getSiteContext();
  const title = 'Your account is approved';
  const body = `
    <p>Hi ${escapeHtml(user.fullName)},</p>
    <p>Your <strong>${escapeHtml(ctx.siteName)}</strong> account has been approved.
    You can now sign in and start sharing innovations.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Account approved`,
    html: layout({
      ctx,
      title,
      preheader: 'You can now sign in',
      bodyHtml: body,
      ctaText: 'Sign in',
      ctaUrl: ctx.loginUrl,
    }),
    text: toText([
      `Hi ${user.fullName},`,
      `Your ${ctx.siteName} account is approved. Sign in: ${ctx.loginUrl}`,
    ]),
  };
}

async function accountRejected(user, reason) {
  const ctx = await getSiteContext();
  const title = 'Registration not approved';
  const body = `
    <p>Hi ${escapeHtml(user.fullName)},</p>
    <p>Unfortunately your registration on <strong>${escapeHtml(ctx.siteName)}</strong> was not approved.</p>
    ${reason ? `<p><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ''}
    <p>If you believe this was a mistake, contact
    <a href="mailto:${ctx.supportEmail}" style="color:#0B6E4F;">${escapeHtml(ctx.supportEmail)}</a>.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Registration not approved`,
    html: layout({ ctx, title, bodyHtml: body }),
    text: toText([
      `Hi ${user.fullName},`,
      `Your registration was not approved.${reason ? ` Reason: ${reason}` : ''}`,
      `Support: ${ctx.supportEmail}`,
    ]),
  };
}

async function accountInactive(user) {
  const ctx = await getSiteContext();
  const title = 'Your account has been deactivated';
  const body = `
    <p>Hi ${escapeHtml(user.fullName)},</p>
    <p>Your account on <strong>${escapeHtml(ctx.siteName)}</strong> has been deactivated.</p>
    <p>Contact <a href="mailto:${ctx.supportEmail}" style="color:#0B6E4F;">${escapeHtml(ctx.supportEmail)}</a>
    if you need help restoring access.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Account deactivated`,
    html: layout({ ctx, title, bodyHtml: body }),
    text: toText([`Hi ${user.fullName},`, `Your account has been deactivated.`, `Support: ${ctx.supportEmail}`]),
  };
}

async function passwordChanged(user) {
  const ctx = await getSiteContext();
  const title = 'Your password was changed';
  const body = `
    <p>Hi ${escapeHtml(user.fullName)},</p>
    <p>Your password on <strong>${escapeHtml(ctx.siteName)}</strong> was just changed.</p>
    <p>If this wasn't you, contact
    <a href="mailto:${ctx.supportEmail}" style="color:#0B6E4F;">${escapeHtml(ctx.supportEmail)}</a> immediately.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Password changed`,
    html: layout({ ctx, title, bodyHtml: body }),
    text: toText([`Hi ${user.fullName},`, `Your password was just changed.`, `Support: ${ctx.supportEmail}`]),
  };
}

async function passwordResetLink(user, resetUrl, ttlMinutes) {
  const ctx = await getSiteContext();
  const title = 'Reset your password';
  const body = `
    <p>Hi ${escapeHtml(user.fullName)},</p>
    <p>We received a request to reset your password on <strong>${escapeHtml(ctx.siteName)}</strong>.</p>
    <p>This link expires in ${ttlMinutes} minutes. If you didn't request it, you can ignore this email.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Reset your password`,
    html: layout({
      ctx,
      title,
      preheader: 'Password reset link',
      bodyHtml: body,
      ctaText: 'Reset password',
      ctaUrl: resetUrl,
      footerNote: `If the button doesn't work, copy this link: ${resetUrl}`,
    }),
    text: toText([`Hi ${user.fullName},`, `Reset your password: ${resetUrl}`, `Expires in ${ttlMinutes} minutes.`]),
  };
}

async function verifyEmailLink(user, verifyUrl, ttlHours) {
  const ctx = await getSiteContext();
  const title = 'Verify your email';
  const body = `
    <p>Hi ${escapeHtml(user.fullName)},</p>
    <p>Please confirm your email to finish setting up your
    <strong>${escapeHtml(ctx.siteName)}</strong> account.</p>
    <p>This link expires in ${ttlHours} hours.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Verify your email`,
    html: layout({
      ctx,
      title,
      preheader: 'Verify your email address',
      bodyHtml: body,
      ctaText: 'Verify email',
      ctaUrl: verifyUrl,
      footerNote: `If the button doesn't work, copy this link: ${verifyUrl}`,
    }),
    text: toText([`Hi ${user.fullName},`, `Verify your email: ${verifyUrl}`, `Expires in ${ttlHours} hours.`]),
  };
}

async function collaborationRequest({ owner, requester, innovation, message, link }) {
  const ctx = await getSiteContext();
  const title = 'New collaboration request';
  const body = `
    <p>Hi ${escapeHtml(owner.fullName)},</p>
    <p><strong>${escapeHtml(requester.fullName)}</strong> wants to collaborate on
    <strong>${escapeHtml(innovation.title)}</strong>.</p>
    ${requester.email ? `<p>Reply to <a href="mailto:${escapeHtml(requester.email)}">${escapeHtml(requester.email)}</a>.</p>` : ''}
    ${message ? `<p><strong>Message:</strong></p><blockquote>${escapeHtml(message)}</blockquote>` : ''}
  `;
  return {
    subject: `[${ctx.siteName}] New collaboration request`,
    html: layout({
      ctx,
      title,
      bodyHtml: body,
      ctaText: 'View request',
      ctaUrl: link,
    }),
    text: toText([
      `Hi ${owner.fullName},`,
      `${requester.fullName} wants to collaborate on "${innovation.title}".`,
      requester.email ? `Reply to: ${requester.email}` : '',
      message ? `Message: ${message}` : '',
      link,
    ]),
  };
}

async function collaborationAccepted({ requester, owner, innovation, link }) {
  const ctx = await getSiteContext();
  const title = 'Collaboration request accepted';
  const body = `
    <p>Hi ${escapeHtml(requester.fullName)},</p>
    <p><strong>${escapeHtml(owner.fullName)}</strong> accepted your collaboration request on
    <strong>${escapeHtml(innovation.title)}</strong>. You can now message each other.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Collaboration accepted`,
    html: layout({ ctx, title, bodyHtml: body, ctaText: 'Open conversation', ctaUrl: link }),
    text: toText([`Hi ${requester.fullName},`, `Your request on "${innovation.title}" was accepted.`, link]),
  };
}

async function collaborationDeclined({ requester, innovation }) {
  const ctx = await getSiteContext();
  const title = 'Collaboration request declined';
  const body = `
    <p>Hi ${escapeHtml(requester.fullName)},</p>
    <p>Your collaboration request on <strong>${escapeHtml(innovation.title)}</strong> was declined.</p>
  `;
  return {
    subject: `[${ctx.siteName}] Collaboration request declined`,
    html: layout({ ctx, title, bodyHtml: body }),
    text: toText([`Hi ${requester.fullName},`, `Your collaboration request on "${innovation.title}" was declined.`]),
  };
}

async function commentNotification({ owner, commenter, targetTitle, comment, link }) {
  const ctx = await getSiteContext();
  const title = 'New comment';
  const body = `
    <p>Hi ${escapeHtml(owner.fullName)},</p>
    <p><strong>${escapeHtml(commenter.fullName)}</strong> commented on <strong>${escapeHtml(targetTitle)}</strong>:</p>
    <blockquote style="margin:12px 0;padding:12px 16px;background:#F9FAFB;border-left:3px solid #0B6E4F;color:#374151;">
      ${escapeHtml(comment)}
    </blockquote>
  `;
  return {
    subject: `[${ctx.siteName}] New comment on ${targetTitle}`,
    html: layout({ ctx, title, bodyHtml: body, ctaText: 'View', ctaUrl: link }),
    text: toText([`Hi ${owner.fullName},`, `${commenter.fullName} commented on "${targetTitle}":`, comment, link]),
  };
}

async function innovationStatus({ owner, innovation, status, reason, link }) {
  const ctx = await getSiteContext();
  const title = `Innovation ${status}`;
  const body = `
    <p>Hi ${escapeHtml(owner.fullName)},</p>
    <p>Your innovation <strong>${escapeHtml(innovation.title)}</strong> is now
    <strong>${escapeHtml(status)}</strong>.</p>
    ${reason ? `<p><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ''}
  `;
  return {
    subject: `[${ctx.siteName}] Innovation ${status}`,
    html: layout({ ctx, title, bodyHtml: body, ctaText: 'View innovation', ctaUrl: link }),
    text: toText([`Hi ${owner.fullName},`, `"${innovation.title}" is now ${status}.${reason ? ` Reason: ${reason}` : ''}`, link]),
  };
}

async function innovationRevisionStatus({ owner, innovation, status, reason, link }) {
  const ctx = await getSiteContext();
  const approved = status === 'approved';
  const title = approved ? 'Innovation update approved' : 'Changes requested on innovation';
  const message = approved
    ? 'Your submitted changes have been approved and are now public.'
    : 'Your submitted changes were not approved. Review the reason and update your revision.';
  const body = `
    <p>Hi ${escapeHtml(owner.fullName)},</p>
    <p>${escapeHtml(message)} Innovation: <strong>${escapeHtml(innovation.title)}</strong>.</p>
    ${reason ? `<p><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ''}
  `;
  return {
    subject: `[${ctx.siteName}] ${title}`,
    html: layout({
      ctx,
      title,
      bodyHtml: body,
      ctaText: approved ? 'View innovation' : 'Update your revision',
      ctaUrl: link,
    }),
    text: toText([`Hi ${owner.fullName},`, message, `"${innovation.title}"`, reason ? `Reason: ${reason}` : '', link]),
  };
}

async function ideaStatus({ author, idea, status, reason, link }) {
  const ctx = await getSiteContext();
  const title = `Idea ${status}`;
  const body = `
    <p>Hi ${escapeHtml(author.fullName)},</p>
    <p>Your idea <strong>${escapeHtml(idea.title)}</strong> is now
    <strong>${escapeHtml(status)}</strong>.</p>
    ${reason ? `<p><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ''}
  `;
  return {
    subject: `[${ctx.siteName}] Idea ${status}`,
    html: layout({ ctx, title, bodyHtml: body, ctaText: 'View idea', ctaUrl: link }),
    text: toText([`Hi ${author.fullName},`, `"${idea.title}" is now ${status}.`, link]),
  };
}

async function raw({ subject, bodyHtml, text, ctaText, ctaUrl, title }) {
  const ctx = await getSiteContext();
  return {
    subject,
    html: layout({ ctx, title: title || subject, bodyHtml, ctaText, ctaUrl }),
    text: text || subject,
  };
}

module.exports = {
  escapeHtml,
  pendingApproval,
  newRegistrationAdmin,
  adminReviewSubmission,
  accountApproved,
  accountRejected,
  accountInactive,
  passwordChanged,
  passwordResetLink,
  verifyEmailLink,
  collaborationRequest,
  collaborationAccepted,
  collaborationDeclined,
  commentNotification,
  innovationStatus,
  innovationRevisionStatus,
  ideaStatus,
  raw,
};