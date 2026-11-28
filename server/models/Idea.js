const mongoose = require('mongoose');

const ideaSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    field: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', required: true },
    tags: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['pending', 'published', 'rejected', 'inactive'],
      default: 'pending',
    },
    likes: { type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] },
    likesCount: { type: Number, default: 0 },
    rejectionReason: { type: String, default: '' },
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

ideaSchema.index({ status: 1, field: 1 });
ideaSchema.index({ author: 1 });
ideaSchema.index({ likesCount: -1 });

module.exports = mongoose.model('Idea', ideaSchema);