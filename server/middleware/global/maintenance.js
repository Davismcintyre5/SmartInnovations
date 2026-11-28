const env = require('../../config/env');

function maintenance(req, res, next) {
  if (!env.MAINTENANCE_MODE) return next();
  if (req.path === '/health') return next();
  if (req.path.startsWith('/api/admin')) return next();

  return res.status(503).json({
    success: false,
    message: 'Service temporarily unavailable — maintenance in progress',
  });
}

module.exports = maintenance;