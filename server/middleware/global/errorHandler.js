const ApiError = require('../../utils/apiError');
const apiResponse = require('../../utils/apiResponse');
const logger = require('../../utils/logger');
const env = require('../../config/env');

function notFound(req, res) {
  return apiResponse.error(res, 'Route not found', 404);
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let message = 'Internal server error';
  let details;
  let operational = false;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    details = err.details || undefined;
    operational = err.isOperational;
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 422;
    message = 'Validation failed';
    details = Object.fromEntries(
      Object.entries(err.errors).map(([k, v]) => [k, v.message])
    );
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token expired';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.message;
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Payload too large';
  }

  const logMeta = { reqId: req.id, status, method: req.method, path: req.originalUrl };
  if (!operational) logMeta.stack = err.stack;
  if (status >= 500) logger.error(err.message || 'error', logMeta);
  else logger.warn(err.message || 'error', logMeta);

  const body = { success: false, message };
  if (details !== undefined) body.details = details;
  if (env.NODE_ENV !== 'production' && status >= 500) body.stack = err.stack;

  return res.status(status).json(body);
}

module.exports = { notFound, errorHandler };