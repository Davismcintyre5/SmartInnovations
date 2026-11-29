const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['innovation', 'idea'], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    body: { type: String, required: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['visible', 'hidden', 'deleted'],
      default: 'visible',
    },
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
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

commentSchema.index({ targetType: 1, targetId: 1, status: 1, createdAt: -1 });
commentSchema.index({ author: 1 });

module.exports = mongoose.model('Comment', commentSchema);