require('dotenv').config();

const required = [
  'NODE_ENV', 'PORT', 'API_URL', 'APP_URL', 'MONGODB_URI',
  'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET',
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
  'HDM_API_KEY', 'HDM_API_URL', 'HDM_FROM_EMAIL', 'HDM_FROM_NAME',
  'HDMAI_API_KEY', 'HDMAI_API_URL',
];

const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  throw new Error(`Missing required env vars: ${missing.join(', ')}`);
}

const bool = (v, d = false) => (v === undefined ? d : String(v).toLowerCase() === 'true');
const num = (v, d) => (v === undefined || v === '' ? d : Number(v));

const APP_URL = process.env.APP_URL;

const env = Object.freeze({
  NODE_ENV: process.env.NODE_ENV,
  PORT: num(process.env.PORT, 5000),

  API_URL: process.env.API_URL,
  APP_URL,
  ADMIN_URL: process.env.ADMIN_URL || `${APP_URL}/admin`,

  MONGODB_URI: process.env.MONGODB_URI,

  REDIS_ENABLED: bool(process.env.REDIS_ENABLED, true),
  REDIS_URL: process.env.REDIS_URL || '',

  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || '15m',
  JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || '7d',

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,

  HDM_API_KEY: process.env.HDM_API_KEY,
  HDM_API_URL: process.env.HDM_API_URL,
  HDM_FROM_EMAIL: process.env.HDM_FROM_EMAIL,
  HDM_FROM_NAME: process.env.HDM_FROM_NAME,

  HDM_SMS_SENDER: process.env.HDM_SMS_SENDER || 'HDM BRIDGE',
  HDM_SMS_ENABLED: bool(process.env.HDM_SMS_ENABLED, false),
  HDM_SMS_TYPE: process.env.HDM_SMS_TYPE || 'transactional',

  HDMAI_API_KEY: process.env.HDMAI_API_KEY,
  HDMAI_API_URL: process.env.HDMAI_API_URL,

  KEEP_ALIVE_ENABLED: bool(process.env.KEEP_ALIVE_ENABLED, false),
  KEEP_ALIVE_VERBOSE: bool(process.env.KEEP_ALIVE_VERBOSE, false),

  RATE_LIMIT_WINDOW_MS: num(process.env.RATE_LIMIT_WINDOW_MS, 900000),
  RATE_LIMIT_MAX: num(process.env.RATE_LIMIT_MAX, 300),
  AUTH_RATE_LIMIT_MAX: num(process.env.AUTH_RATE_LIMIT_MAX, 10),

  MAINTENANCE_MODE: bool(process.env.MAINTENANCE_MODE, false),
  BOT_PROTECTION_ENABLED: bool(process.env.BOT_PROTECTION_ENABLED, true),
});

if (env.REDIS_ENABLED && !env.REDIS_URL) {
  throw new Error('REDIS_URL is required when REDIS_ENABLED=true');
}

module.exports = env;