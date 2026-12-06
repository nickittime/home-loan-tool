import mongoose, { Schema } from 'mongoose';

const opts = { timestamps: true, versionKey: false } as const;
const model = <T extends Schema>(name: string, schema: T) => mongoose.model(name, schema);

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin', 'partner'], default: 'user' },
  partnerId: String,
  partnerName: String,
  verified: { type: Boolean, default: false },
  codeHash: String,
  codeExpires: Date,
  codeAttempts: { type: Number, default: 0 },
}, opts));

export const Session = model('Session', new Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, opts));

export const Product = model('Product', new Schema({
  pid: { type: String, required: true, unique: true },
  data: { type: Schema.Types.Mixed, required: true }, // validated by zod before every write
}, opts));

export const RuleVersion = model('RuleVersion', new Schema({
  version: { type: String, required: true, unique: true },
  rules: { type: Schema.Types.Mixed, required: true },
}, opts));

export const SavedCheck = model('SavedCheck', new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  label: String,
  input: { type: Schema.Types.Mixed, required: true },
  result: { type: Schema.Types.Mixed, required: true },
  rateVersion: String,
}, opts));

const applicationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  productId: { type: String, required: true },
  lenderId: { type: String, required: true, index: true },
  lenderName: String,
  purpose: String,
  status: { type: String, enum: ['submitted', 'contacted', 'pre_approved', 'declined', 'withdrawn'], default: 'submitted' },
  amount: Number,
  tenureMonths: Number,
  estimate: Schema.Types.Mixed,
  request: Schema.Types.Mixed,
  applicantName: String,
  phone: String,
  city: String,
  consentVersion: String,
  preApproval: Schema.Types.Mixed,
}, opts);
applicationSchema.index(
  { userId: 1, productId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['submitted', 'contacted', 'pre_approved', 'declined'] } } },
);
export const Application = model('Application', applicationSchema);

/** Kept after account deletion (holds no contact details). Retention period needs legal advice. */
export const ConsentRecord = model('ConsentRecord', new Schema({
  userId: Schema.Types.ObjectId,
  applicationId: Schema.Types.ObjectId,
  purpose: String,
  textVersion: String,
  text: String,
  grantedAt: Date,
  withdrawnAt: Date,
}, opts));

export const Waitlist = model('Waitlist', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  consentVersion: String,
}, opts));

export const UsageEvent = model('UsageEvent', new Schema({
  name: { type: String, required: true, index: true },
  resultState: String,
  savingsBand: String,
  breakEvenBand: String,
  survey: Schema.Types.Mixed,
  day: String,
}, { versionKey: false }));

export const AuditEntry = model('AuditEntry', new Schema({
  seq: { type: Number, required: true, unique: true },
  at: { type: String, required: true },
  actor: String,
  action: String,
  target: String,
  prevHash: String,
  hash: String,
}, { versionKey: false }));
