const mongoose = require('mongoose');

const legalDocumentSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, maxlength: 500, default: '' },
    sections: [
      {
        _id: false,
        heading: { type: String, required: true },
        body: { type: String, required: true },
      },
    ],
    version: { type: String, default: '1.0.0' },
    lastUpdated: { type: Date, default: Date.now },
    effectiveDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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

legalDocumentSchema.index({ isActive: 1 });

legalDocumentSchema.pre('save', function touchUpdated(next) {
  if (this.isModified('sections') || this.isModified('summary') || this.isModified('title')) {
    this.lastUpdated = new Date();
  }
  next();
});

module.exports = mongoose.model('LegalDocument', legalDocumentSchema);