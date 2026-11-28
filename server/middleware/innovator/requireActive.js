const ApiError = require('../../utils/apiError');

function requireActive(req, res, next) {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.status !== 'active') {
    return next(ApiError.forbidden('Account is not active'));
  }
  next();
}

module.exports = { requireActive };