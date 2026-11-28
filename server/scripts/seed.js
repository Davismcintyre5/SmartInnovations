#!/usr/bin/env node
require('./dnsSet');
require('dotenv').config();

const mongoose = require('mongoose');
const Field = require('../models/Field');
const SiteSettings = require('../models/SiteSettings');
const LegalDocument = require('../models/LegalDocument');
const User = require('../models/User');
const UserSettings = require('../models/UserSettings');
const Innovation = require('../models/Innovation');
const slugify = require('../utils/slugify');

const FIELDS = [
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Agricultural Science',
  'ICT / Computer Science',
  'Health Sciences',
  'Business & Entrepreneurship',
  'Applied Sciences',
  'Automotive Engineering',
  'Building & Construction',
];

const LEGAL_DOCS = [
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    summary: 'How we collect, use and protect your information.',
    sections: [
      { heading: 'Information We Collect', body: 'Name, email, phone, location, profession, innovation content and images you provide.' },
      { heading: 'How We Use It', body: 'Account approval, notifications, collaboration features and displaying published innovations.' },
      { heading: 'Third Parties', body: 'Cloudinary (image hosting), HDM Bridge (email and SMS), HDM AI (assistance features).' },
      { heading: 'Your Rights', body: 'You may request access, correction or deletion by contacting support.' },
    ],
  },
  {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    summary: 'Rules for using the RVNP Innovation Hub.',
    sections: [
      { heading: 'Eligibility', body: 'Open to RVNP students, staff and approved external innovators.' },
      { heading: 'Account Approval', body: 'Registrations are reviewed by administrators before activation.' },
      { heading: 'Intellectual Property', body: 'Innovators retain ownership of their work; RVNP is granted a display license.' },
      { heading: 'Moderation', body: 'Administrators may edit, hide or remove content that violates guidelines.' },
    ],
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    summary: 'How cookies are used on the platform.',
    sections: [
      { heading: 'Essential Cookies', body: 'An httpOnly refresh cookie keeps you signed in securely.' },
      { heading: 'No Tracking', body: 'We do not use advertising or third-party tracking cookies.' },
      { heading: 'Managing Cookies', body: 'Clearing cookies in your browser will sign you out.' },
    ],
  },
  {
    slug: 'content-guidelines',
    title: 'Content Guidelines',
    summary: 'Rules for posting innovations, ideas and comments.',
    sections: [
      { heading: 'Original Work', body: 'Post only your own work. Attribution is required when building on others.' },
      { heading: 'Images', body: 'Up to 6 images per innovation. No offensive or misleading content.' },
      { heading: 'Conduct', body: 'Be respectful in comments and messages. Harassment results in suspension.' },
    ],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected: ${mongoose.connection.host}\n`);

  let created = 0;
  let updated = 0;

  for (let i = 0; i < FIELDS.length; i += 1) {
    const name = FIELDS[i];
    const slug = slugify(name);
    const res = await Field.updateOne(
      { slug },
      { $setOnInsert: { name, slug, sortOrder: i, isActive: true } },
      { upsert: true }
    );
    if (res.upsertedCount) created += 1;
    else if (res.matchedCount) updated += 1;
  }
  console.log(`Fields: ${created} created, ${updated} already present`);

  const settings = await SiteSettings.getSingleton();
  console.log(`SiteSettings: ${settings.isNew ? 'created' : 'present'}`);

  let legalCreated = 0;
  let legalPresent = 0;
  for (const doc of LEGAL_DOCS) {
    const res = await LegalDocument.updateOne(
      { slug: doc.slug },
      { $setOnInsert: { ...doc, isActive: true, version: '1.0.0', lastUpdated: new Date() } },
      { upsert: true }
    );
    if (res.upsertedCount) legalCreated += 1;
    else legalPresent += 1;
  }
  console.log(`Legal docs: ${legalCreated} created, ${legalPresent} present`);

  if (process.argv.includes('--with-demo')) {
    const demoEmail = 'demo.innovator@rvnp.ac.ke';
    let demo = await User.findOne({ email: demoEmail });
    if (!demo) {
      const field = await Field.findOne({ slug: 'agricultural-science' });
      demo = await User.create({
        fullName: 'Demo Innovator',
        email: demoEmail,
        password: 'DemoPass1234',
        profession: 'Agricultural Scientist',
        field: field ? field._id : null,
        role: 'innovator',
        status: 'active',
        emailVerified: true,
        emailVerifiedAt: new Date(),
      });
      await UserSettings.create({ user: demo._id });
      console.log(`Demo user: created (${demoEmail} / DemoPass1234)`);
    } else {
      console.log('Demo user: present');
    }

    const demoField = await Field.findOne({ slug: 'agricultural-science' });
    const count = await Innovation.countDocuments({ owner: demo._id });
    if (count === 0 && demoField) {
      await Innovation.create({
        owner: demo._id,
        title: 'Automatic Homemade Incubator',
        oneLiner: 'Low-cost incubator improving hatch rates for smallholder poultry farmers.',
        field: demoField._id,
        tags: ['poultry', 'incubator', 'agriculture'],
        problem: 'Smallholder farmers face low hatch rates without reliable incubation.',
        solution: 'A low-cost temperature-controlled incubator built from locally available parts.',
        stage: 'prototype',
        collaborationNeeds: ['funding', 'testing-site'],
        status: 'published',
        isActive: true,
        publishedAt: new Date(),
      });
      console.log('Demo innovation: created');
    } else {
      console.log('Demo innovation: present or skipped');
    }
  }

  console.log('\nSeed complete');
  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});