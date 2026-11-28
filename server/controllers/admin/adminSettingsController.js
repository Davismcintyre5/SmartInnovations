const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const AdminSettings = require('../../models/AdminSettings');
const pick = require('../../utils/pick');

const BACKUP_KEYS = [
  'enabled', 'frequency', 'hour', 'minute',
  'dayOfWeek', 'dayOfMonth',
  'collections', 'emailOnCompletion', 'emailRecipients', 'keepLast',
];

const get = asyncHandler(async (req, res) => {
  let doc = await AdminSettings.findOne({ user: req.user.id });
  if (!doc) doc = await AdminSettings.create({ user: req.user.id });
  return apiResponse.success(res, doc);
});

const update = asyncHandler(async (req, res) => {
  const incoming = pick(req.body || {}, BACKUP_KEYS);
  let doc = await AdminSettings.findOne({ user: req.user.id });
  if (!doc) doc = await AdminSettings.create({ user: req.user.id });

  for (const key of BACKUP_KEYS) {
    if (incoming[key] !== undefined) doc.backup[key] = incoming[key];
  }
  await doc.save();
  return apiResponse.success(res, doc);
});

module.exports = { get, update };