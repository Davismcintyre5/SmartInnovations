const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const { getSiteContext } = require('../../utils/siteContext');

const getPublicSettings = asyncHandler(async (req, res) => {
  const ctx = await getSiteContext({ fresh: true });
  const {
    siteName, registrationOpen, publicMaintenanceMode, portalMaintenanceMode, schoolName,
    supportEmail, supportPhone, supportWhatsapp,
    schoolAddress, schoolWebsite, contactHours,
    admissionUrl, admissionLabel,
    socialLinks, customLinks, footerText,
    announcement, year,
  } = ctx;

  return apiResponse.success(res, {
    siteName, registrationOpen, publicMaintenanceMode, portalMaintenanceMode, schoolName,
    supportEmail, supportPhone, supportWhatsapp,
    schoolAddress, schoolWebsite, contactHours,
    admissionUrl, admissionLabel,
    socialLinks, customLinks, footerText,
    announcement, year,
  });
});

module.exports = { getPublicSettings };