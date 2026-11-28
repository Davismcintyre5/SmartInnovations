const { getSiteContext } = require('../utils/siteContext');

function truncate(msg, max = 160) {
  if (msg.length <= max) return msg;
  return msg.slice(0, max - 3) + '...';
}

async function accountApproved() {
  const ctx = await getSiteContext();
  return { message: truncate(`RVNP Innovation Hub: your account is approved. Sign in: ${ctx.loginUrl}`) };
}

async function accountRejected() {
  return { message: 'RVNP Innovation Hub: registration not approved. Check your email for details.' };
}

async function collaborationRequest({ innovation }) {
  return { message: truncate(`RVNP Innovation Hub: new collaboration request on "${innovation.title}".`) };
}

async function collaborationAccepted({ innovation }) {
  return { message: truncate(`RVNP Innovation Hub: collaboration on "${innovation.title}" accepted.`) };
}

async function innovationPublished({ innovation }) {
  return { message: truncate(`RVNP Innovation Hub: "${innovation.title}" is now published.`) };
}

async function otp(code) {
  return { message: `Your RVNP Innovation Hub code is ${code}. Expires in 10 minutes.` };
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