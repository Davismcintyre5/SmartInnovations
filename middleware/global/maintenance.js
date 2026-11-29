const env = require('../../config/env');
const asyncHandler = require('../../utils/asyncHandler');
const { getSiteContext } = require('../../utils/siteContext');

function isPathOrSubpath(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

const maintenance = asyncHandler(async (req, res, next) => {
  if (req.path === '/health' || isPathOrSubpath(req.path, '/api/admin')) {
    return next();
  }

  if (env.MAINTENANCE_MODE) {
    return res.status(503).json({
      success: false,
      message: 'Service temporarily unavailable — maintenance in progress',
    });
  }

  if (req.path === '/api/settings/public') return next();
  if (!req.path.startsWith('/api/')) return next();

  const isPortalApi = isPathOrSubpath(req.path, '/api/innovator');
  const isAuthApi = isPathOrSubpath(req.path, '/api/auth');
  const isRegistrationRequest = req.path === '/api/auth/register';

  if (isAuthApi && !isRegistrationRequest) return next();

  const settings = await getSiteContext();
  const isInMaintenance = isPortalApi
    ? settings.portalMaintenanceMode
    : settings.publicMaintenanceMode;

  if (!isInMaintenance) return next();

  return res.status(503).json({
    success: false,
    message: isPortalApi
      ? 'Innovator portal temporarily unavailable — maintenance in progress'
      : 'Public site temporarily unavailable — maintenance in progress',
  });
});

module.exports = maintenance;
