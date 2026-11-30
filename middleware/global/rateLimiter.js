const rateLimit = require('express-rate-limit');
const env = require('../../config/env');
const { cacheClient } = require('../../config/redis');

function buildStore(prefix) {
  if (!env.REDIS_ENABLED || !cacheClient) return undefined;
  const { RedisStore } = require('rate-limit-redis');
  return new RedisStore({
    sendCommand: (...args) => cacheClient.call(...args),
    prefix: `rl:${prefix}:`,
  });
}

function makeLimiter({ windowMs, max, message, prefix }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    store: buildStore(prefix),
    message: { success: false, message },
  });
}

const apiLimiter = makeLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  message: 'Too many requests',
  prefix: 'api',
});

const authLimiter = makeLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  message: 'Too many authentication attempts',
  prefix: 'auth',
});

const uploadLimiter = makeLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: 'Upload limit reached, try again later',
  prefix: 'upload',
});

const messageLimiter = makeLimiter({
  windowMs: 5 * 60 * 1000,
  max: 30,
  message: 'Message rate limit reached',
  prefix: 'message',
});

const publicContactLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many contact requests. Please try again later.',
  prefix: 'public-contact',
});

module.exports = { apiLimiter, authLimiter, uploadLimiter, messageLimiter, publicContactLimiter };