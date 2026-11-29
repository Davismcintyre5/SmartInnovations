const { getSiteContext } = require('../utils/siteContext');

function truncate(msg, max = 160) {
  if (msg.length <= max) return msg;
  return msg.slice(0, max - 3) + '...';
}

async function accountApproved() {
  const ctx = await getSiteContext();
  return { message: truncate(`${ctx.siteName}: your account is approved. Sign in: ${ctx.loginUrl}`) };
}

async function accountRejected() {
  const ctx = await getSiteContext();
  return { message: `${ctx.siteName}: registration not approved. Check your email for details.` };
}

async function collaborationRequest({ innovation }) {
  const ctx = await getSiteContext();
  return { message: truncate(`${ctx.siteName}: new collaboration request on "${innovation.title}".`) };
}

async function collaborationAccepted({ innovation }) {
  const ctx = await getSiteContext();
  return { message: truncate(`${ctx.siteName}: collaboration on "${innovation.title}" accepted.`) };
}

async function innovationPublished({ innovation }) {
  const ctx = await getSiteContext();
  return { message: truncate(`${ctx.siteName}: "${innovation.title}" is now published.`) };
}

async function otp(code) {
  const ctx = await getSiteContext();
  return { message: `Your ${ctx.siteName} code is ${code}. Expires in 10 minutes.` };
}

async function raw(message) {
  return { message: truncate(message) };
}

module.exports = {
  accountApproved,
  accountRejected,
  collaborationRequest,
  collaborationAccepted,
  innovationPublished,
  otp,
  raw,
};