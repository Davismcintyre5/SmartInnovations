const mongoose = require('mongoose');

const siteSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'site' },
    siteName: { type: String, default: 'RVNP Innovation Hub' },
    schoolName: { type: String, default: 'Rift Valley National Polytechnic' },
    supportEmail: { type: String, default: '' },
    supportPhone: { type: String, default: '' },
    supportWhatsapp: { type: String, default: '' },
    schoolAddress: { type: String, default: '' },
    schoolWebsite: { type: String, default: '' },
    contactHours: { type: String, default: '' },
    admissionUrl: { type: String, default: '' },
    admissionLabel: { type: String, default: 'Apply for Admission at RVNP' },
    socialLinks: {
      facebook: { type: String, default: '' },
      twitter: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    customLinks: [
      {
        _id: false,
        label: { type: String, required: true },
        url: { type: String, required: true },
        sortOrder: { type: Number, default: 0 },
      },
    ],
    footerText: { type: String, default: '' },
    registrationOpen: { type: Boolean, default: true },
    publicMaintenanceMode: { type: Boolean, default: false },
    portalMaintenanceMode: { type: Boolean, default: false },
    featuredLimit: { type: Number, default: 6 },
    announcement: { type: String, default: '' },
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

siteSettingsSchema.statics.getSingleton = async function getSingleton() {
  return this.findByIdAndUpdate(
    'site',
    { $setOnInsert: { _id: 'site' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);