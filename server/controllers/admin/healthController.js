const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const env = require('../../config/env');
const { cacheClient } = require('../../config/redis');

const ping = (req, res) => {
  res.status(200).json({
    ok: true,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

const details = asyncHandler(async (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  let redisUp = 'skip';
  if (env.REDIS_ENABLED && cacheClient) {
    try {
      await cacheClient.ping();
      redisUp = 'up';
    } catch {
      redisUp = 'down';
    }
  }

  const checks = {
    db: dbUp ? 'up' : 'down',
    redis: redisUp,
    cloudinary: env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'missing',
    hdmBridge: env.HDM_API_KEY ? 'configured' : 'missing',
    hdmai: env.HDMAI_API_KEY ? 'configured' : 'missing',
  };

  const degraded =
    checks.db !== 'up' ||
    checks.redis === 'down' ||
    checks.cloudinary === 'missing' ||
    checks.hdmBridge === 'missing' ||
    checks.hdmai === 'missing';

  return apiResponse.success(res, {
    status: degraded ? 'degraded' : 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    version: { name: 'rvnp-innovation-hub-server', version: '1.0.0', env: env.NODE_ENV },
    checks,
  });
});

module.exports = { ping, details };