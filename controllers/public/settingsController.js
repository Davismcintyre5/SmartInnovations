const { readFile } = require('node:fs/promises');
const path = require('node:path');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const { getSiteContext } = require('../../utils/siteContext');

function getShortName(siteName) {
  return siteName.trim().slice(0, 12).trimEnd();
}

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

const getManifest = asyncHandler(async (req, res) => {
  const { siteName } = await getSiteContext({ fresh: true });
  const manifestPath = path.resolve(__dirname, '../../client/public/manifest.webmanifest');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.name = siteName;
  manifest.short_name = getShortName(siteName);
  manifest.description = `${siteName} — discover innovations, share ideas, and collaborate.`;

  res
    .set('Cache-Control', 'no-store')
    .set('Content-Type', 'application/manifest+json; charset=utf-8')
    .send(JSON.stringify(manifest));
});

module.exports = { getPublicSettings, getManifest };