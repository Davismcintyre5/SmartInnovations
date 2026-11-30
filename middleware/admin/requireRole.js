const ApiError = require('../../utils/apiError');
const { hasRole } = require('../../utils/userRoles');

function requireRole(...roles) {
  return function guard(req, res, next) {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.some((role) => hasRole(req.user, role))) return next(ApiError.forbidden());
    next();
  };
}

module.exports = { requireRole };