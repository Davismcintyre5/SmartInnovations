const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const Field = require('../../models/Field');

const list = asyncHandler(async (req, res) => {
  const items = await Field.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  return apiResponse.success(res, items);
});

module.exports = { list };