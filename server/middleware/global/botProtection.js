const env = require('../../config/env');
const logger = require('../../utils/logger');

const WRITE_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);
const EXEMPT_PATHS = ['/health'];

function botProtection(req, res, next) {
  if (!env.BOT_PROTECTION_ENABLED) return next();
  if (EXEMPT_PATHS.includes(req.path)) return next();

  const ua = req.headers['user-agent'];
  if (WRITE_METHODS.has(req.method) && (!ua || ua.trim().length === 0)) {
    logger.warn('botProtection blocked request', { reqId: req.id, ip: req.ip, path: req.path });
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  next();
}

module.exports = botProtection;