const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const SiteSettings = require('../../models/SiteSettings');
const { invalidateSiteContext } = require('../../utils/siteContext');

const getSiteSettings = asyncHandler(async (req, res) => {
  const doc = await SiteSettings.getSingleton();
  return apiResponse.success(res, doc);
});

const updateSiteSettings = asyncHandler(async (req, res) => {
  const doc = await SiteSettings.getSingleton();
  const allowed = [
    'siteName', 'schoolName',
    'supportEmail', 'supportPhone', 'supportWhatsapp',
    'schoolAddress', 'schoolWebsite', 'contactHours',
    'admissionUrl', 'admissionLabel',
    'socialLinks', 'customLinks',
    'footerText', 'registrationOpen', 'publicMaintenanceMode', 'portalMaintenanceMode',
    'featuredLimit', 'announcement',
  ];
  for (const key of allowed) {
    if (req.body && req.body[key] !== undefined) doc[key] = req.body[key];
  }
  doc.updatedBy = req.user.id;
  await doc.save();
  invalidateSiteContext();
  return apiResponse.success(res, doc);
});

module.exports = { getSiteSettings, updateSiteSettings };