const ApiError = require('../../utils/apiError');
const asyncHandler = require('../../utils/asyncHandler');
const User = require('../../models/User');
const { verifyAccessToken } = require('../../utils/jwt');

const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Missing or malformed token');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const user = await User.findById(payload.id).select('role roles status deletedAt');
  if (!user || user.deletedAt) throw ApiError.unauthorized('Invalid or expired token');

  req.user = { id: user._id.toString(), role: user.role, roles: user.roles, status: user.status };
  next();
});

module.exports = { authenticate };