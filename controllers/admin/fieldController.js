const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Field = require('../../models/Field');
const slugify = require('../../utils/slugify');

const list = asyncHandler(async (req, res) => {
  const items = await Field.find().sort({ sortOrder: 1, name: 1 });
  return apiResponse.success(res, items);
});

const create = asyncHandler(async (req, res) => {
  const { name, description, sortOrder } = req.body || {};
  if (!name) throw ApiError.badRequest('name is required');
  const slug = slugify(name);
  const exists = await Field.findOne({ $or: [{ name }, { slug }] });
  if (exists) throw ApiError.conflict('Field already exists');
  const doc = await Field.create({ name, slug, description, sortOrder: sortOrder || 0 });
  return apiResponse.success(res, doc, undefined, 201);
});

const update = asyncHandler(async (req, res) => {
  const doc = await Field.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Field not found');
  const { name, description, sortOrder, isActive } = req.body || {};
  if (name) {
    doc.name = name;
    doc.slug = slugify(name);
  }
  if (description !== undefined) doc.description = description;
  if (sortOrder !== undefined) doc.sortOrder = sortOrder;
  if (isActive !== undefined) doc.isActive = isActive;
  await doc.save();
  return apiResponse.success(res, doc);
});

const remove = asyncHandler(async (req, res) => {
  const doc = await Field.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Field not found');
  doc.isActive = false;
  await doc.save();
  return apiResponse.success(res, doc);
});

const reactivate = asyncHandler(async (req, res) => {
  const doc = await Field.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Field not found');
  doc.isActive = true;
  await doc.save();
  return apiResponse.success(res, doc);
});

const reorder = asyncHandler(async (req, res) => {
  const { order } = req.body || {};
  if (!Array.isArray(order)) throw ApiError.badRequest('order must be an array of ids');
  await Promise.all(
    order.map((id, idx) => Field.findByIdAndUpdate(id, { sortOrder: idx }))
  );
  return apiResponse.success(res, { updated: order.length });
});

module.exports = { list, create, update, remove, reactivate, reorder };