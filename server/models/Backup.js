const mongoose = require('mongoose');

const backupSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    sizeBytes: { type: Number, default: 0 },
    collections: { type: [String], default: [] },
    counts: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ['running', 'completed', 'failed'], default: 'running' },
    error: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    emailedTo: { type: [String], default: [] },
    durationMs: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.publicId;
        return ret;
      },
    },
  }
);

backupSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Backup', backupSchema);