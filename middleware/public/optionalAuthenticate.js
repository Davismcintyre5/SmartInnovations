const { authenticate } = require('../innovator/auth');

function optionalAuthenticate(req, res, next) {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
}

module.exports = { optionalAuthenticate };
