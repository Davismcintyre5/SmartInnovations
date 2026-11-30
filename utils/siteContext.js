const env = require('../config/env');
const SiteSettings = require('../models/SiteSettings');

let cache = null;
let cacheAt = 0;
const TTL_MS = 60 * 1000;

async function getSiteContext({ fresh = false } = {}) {
  const now = Date.now();
  let settings;

  if (!fresh && cache && now - cacheAt < TTL_MS) {
    settings = cache;
  } else {
    settings = await SiteSettings.getSingleton();
    cache = settings;
    cacheAt = now;
  }

  const appUrl = env.APP_URL.replace(/\/$/, '');
  const adminUrl = env.ADMIN_URL.replace(/\/$/, '');

  return {
    siteName: settings.siteName || 'RVNP Innovation Hub',
    registrationOpen: settings.registrationOpen !== false,
    publicMaintenanceMode: settings.publicMaintenanceMode === true,
    portalMaintenanceMode: settings.portalMaintenanceMode === true,
    schoolName: settings.schoolName || 'Rift Valley National Polytechnic',
    supportEmail: settings.supportEmail || env.HDM_FROM_EMAIL,
    supportPhone: settings.supportPhone || '',
    supportWhatsapp: settings.supportWhatsapp || '',
    schoolAddress: settings.schoolAddress || '',
    schoolWebsite: settings.schoolWebsite || '',
    contactHours: settings.contactHours || '',
    footerText:
      settings.footerText ||
      `© ${new Date().getFullYear()} ${settings.schoolName || 'RVNP'}. All rights reserved.`,
    socialLinks: settings.socialLinks || {},
    admissionUrl: settings.admissionUrl || '',
    admissionLabel: settings.admissionLabel || 'Apply for Admission at RVNP',
    announcement: settings.announcement || '',
    appUrl,
    adminUrl,
    loginUrl: `${appUrl}/login`,
    registerUrl: `${appUrl}/register`,
    resetPasswordUrl: `${appUrl}/reset-password`,
    verifyEmailUrl: `${appUrl}/verify-email`,
    pendingApprovalUrl: `${appUrl}/pending-approval`,
    reviewUsersUrl: `${adminUrl}/users?status=pending`,
    reviewInnovationsUrl: `${adminUrl}/innovations?status=pending`,
    reviewIdeasUrl: `${adminUrl}/ideas?status=pending`,
    year: new Date().getFullYear(),
  };
}

function invalidateSiteContext() {
  cache = null;
  cacheAt = 0;
}

module.exports = { getSiteContext, invalidateSiteContext };