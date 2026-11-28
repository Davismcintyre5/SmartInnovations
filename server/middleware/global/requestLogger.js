const logger = require('../../utils/logger');

function requestLogger(req, res, next) {
  if (req.path === '/health') return next();

  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const meta = {
      reqId: req.id,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      ms: duration,
      ip: req.ip,
    };
    if (req.user && req.user.id) meta.userId = req.user.id;

    if (res.statusCode >= 500) logger.error('request', meta);
    else if (res.statusCode >= 400) logger.warn('request', meta);
    else logger.debug('request', meta);
  });

  next();
}

module.exports = requestLogger;