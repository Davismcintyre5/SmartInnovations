const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const UserSettings = require('../../models/UserSettings');
const pick = require('../../utils/pick');

const EDITABLE = [
  'showContact', 'showEmail', 'allowCollaborationRequests',
  'defaultField', 'defaultStage',
  'notifyEmail', 'notifySms', 'notifyInapp', 'notifyCollaboration', 'notifyComments',
  'profileVisibility', 'language',
];

const getMySettings = asyncHandler(async (req, res) => {
  let doc = await UserSettings.findOne({ user: req.user.id });
  if (!doc) doc = await UserSettings.create({ user: req.user.id });
  return apiResponse.success(res, doc);
});

const updateMySettings = asyncHandler(async (req, res) => {
  const incoming = pick(req.body || {}, EDITABLE);
  let doc = await UserSettings.findOne({ user: req.user.id });
  if (!doc) doc = await UserSettings.create({ user: req.user.id });
  Object.assign(doc, incoming);
  await doc.save();
  return apiResponse.success(res, doc);
});

module.exports = { getMySettings, updateMySettings };