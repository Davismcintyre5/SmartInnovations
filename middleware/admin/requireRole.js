const ApiError = require('../../utils/apiError');

function requireRole(...roles) {
  return function guard(req, res, next) {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
}

module.exports = { requireRole };