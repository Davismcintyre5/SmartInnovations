const ApiError = require('../utils/apiError');

const STATUS_MAP = {
  VALIDATION_001: 400,
  AUTH_001: 401,
  AUTH_003: 401,
  LIMIT_001: 429,
  PAYMENT_REQUIRED: 402,
  TEMPLATE_001: 404,
  EMAIL_SEND_FAILED: 502,
  SMS_SEND_FAILED: 502,
};

function mapHdmError(provider, err) {
  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
    return new ApiError(504, `${provider} upstream timeout`);
  }

  const data = err.response && err.response.data;
  const code = data && data.code;
  const message = (data && data.error) || err.message || `${provider} upstream error`;

  if (code && STATUS_MAP[code]) {
    return new ApiError(STATUS_MAP[code], message, { provider, code });
  }

  const status = err.response ? err.response.status : 502;
  return new ApiError(status >= 400 && status < 600 ? status : 502, message, { provider });
}

module.exports = { mapHdmError };