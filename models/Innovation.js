const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false }
);

const revisionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    oneLiner: { type: String, required: true, maxlength: 160 },
    field: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', required: true },
    tags: { type: [String], default: [] },
    problem: { type: String, default: '', maxlength: 2000 },
    solution: { type: String, default: '', maxlength: 2000 },
    stage: {
      type: String,
      enum: ['concept', 'prototype', 'live', 'patented'],
      required: true,
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (v) => Array.isArray(v) && v.length <= 6,
        message: 'Maximum 6 images allowed',
      },
    },
    videoUrl: { type: String, default: '' },
    collaborationNeeds: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['draft', 'pending', 'rejected'],
      required: true,
      default: 'draft',
    },
    rejectionReason: { type: String, default: '' },
    submittedAt: { type: Date, default: null },
  },
  { _id: false }
);

const innovationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    oneLiner: { type: String, required: true, maxlength: 160 },
    field: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', required: true },
    tags: { type: [String], default: [] },
    problem: { type: String, default: '', maxlength: 2000 },
    solution: { type: String, default: '', maxlength: 2000 },
    stage: {
      type: String,
      enum: ['concept', 'prototype', 'live', 'patented'],
      required: true,
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (v) => Array.isArray(v) && v.length <= 6,
        message: 'Maximum 6 images allowed',
      },
    },
    videoUrl: { type: String, default: '' },
    collaborationNeeds: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['draft', 'pending', 'published', 'rejected', 'inactive'],
      default: 'draft',
    },
    isActive: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
    pendingRevision: { type: revisionSchema, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

innovationSchema.index({ status: 1, isActive: 1, field: 1 });
innovationSchema.index({ owner: 1, createdAt: -1 });
innovationSchema.index({ featured: 1, status: 1 });
innovationSchema.index({ 'pendingRevision.status': 1, createdAt: -1 });
innovationSchema.index(
  { title: 'text', oneLiner: 'text', problem: 'text', solution: 'text', tags: 'text' },
  { weights: { title: 10, oneLiner: 5, tags: 3, problem: 1, solution: 1 } }
);

innovationSchema.pre('save', function setPublishDate(next) {
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Innovation', innovationSchema);