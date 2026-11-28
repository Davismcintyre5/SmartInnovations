const crypto = require('crypto');

function generateRef(prefix = 'REF') {
  const bytes = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${bytes}`;
}

module.exports = { generateRef };