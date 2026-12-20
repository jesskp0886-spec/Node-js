import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const id = (ref) => ({ type: Schema.Types.ObjectId, ref });
const T = { timestamps: true };

export const RELIGIONS = ['Hinduism','Islam','Christianity','Sikhism','Jainism','Buddhism','Zoroastrianism','Online / Virtual Services'];

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: ['user','provider','admin'], default: 'user' },
  addresses: [{ label: String, line1: String, city: String, pinCode: String }],
  refreshTokenHash: { type: String, select: false },
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: Date,
  isActive: { type: Boolean, default: true },
}, T));

export const Provider = model('Provider', new Schema({
  userId: { ...id('User'), unique: true },
  displayName: String,
  religion: { type: String, enum: RELIGIONS },
  denominations: [String],
  languages: [String],
  experienceYears: Number,
  documents: [{ type: { type: String }, url: String }],
  servicePinCodes: [String],
  verificationStatus: { type: String, enum: ['pending','approved','rejected','suspended'], default: 'pending' },
  rejectionReason: String,
  ratingSummary: { avg: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
  walletBalance: { type: Number, default: 0 },
}, T));

export const Category = model('Category', new Schema({
  religion: { type: String, enum: RELIGIONS, required: true },
  name: String,
  slug: { type: String, unique: true },
  description: String,
  defaultMaterialList: [{ item: String, quantity: String }],
  status: { type: String, enum: ['active','inactive'], default: 'active' },
}, T));

const ceremonySchema = new Schema({
  providerId: id('Provider'), categoryId: id('Category'),
  religion: String, denomination: String, language: [String],
  title: String, description: String,
  packages: [{ type: { type: String, enum: ['officiant_only','with_materials'] }, price: Number, durationMins: Number, inclusions: [String], exclusions: [String] }],
  materialChecklist: [{ item: String, quantity: String, providedInKit: Boolean }],
  approvalStatus: { type: String, enum: ['pending','approved','unpublished'], default: 'pending' },
}, T);
ceremonySchema.index({ approvalStatus: 1, religion: 1 });
ceremonySchema.index({ providerId: 1 });
export const Ceremony = model('Ceremony', ceremonySchema);

const slot = new Schema({
  providerId: id('Provider'), date: String, startTime: String, endTime: String,
  isBooked: { type: Boolean, default: false }, isBlocked: { type: Boolean, default: false }, bookingId: id('Booking'),
}, T);
slot.index({ providerId: 1, date: 1, startTime: 1 }, { unique: true });
export const Slot = model('AvailabilitySlot', slot);

const bookingSchema = new Schema({
  bookingNumber: { type: String, unique: true },
  userId: id('User'), providerId: id('Provider'), ceremonyId: id('Ceremony'), slotId: id('AvailabilitySlot'),
  packageSnapshot: Object, materialsIncluded: Boolean, totalAmount: Number,
  venue: { line1: String, city: String, pinCode: String }, notes: String,
  handoverOtp: { type: String, select: false },
  bookingStatus: { type: String, enum: ['pending_payment','confirmed','completed','cancelled'], default: 'pending_payment' },
  paymentStatus: { type: String, enum: ['unpaid','paid','refunded'], default: 'unpaid' },
  expiresAt: Date, // unpaid bookings release their slot after this time (see utils/sweeper.js)
  otpAttempts: { type: Number, default: 0, select: false },
  otpLockedUntil: { type: Date, select: false },
}, T);
bookingSchema.index({ bookingStatus: 1, expiresAt: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ providerId: 1, createdAt: -1 });
export const Booking = model('Booking', bookingSchema);

const paymentSchema = new Schema({
  bookingId: id('Booking'), userId: id('User'), providerId: id('Provider'),
  gatewayOrderId: String, gatewayPaymentId: String,
  amount: Number, commissionAmount: Number,
  status: { type: String, enum: ['created','paid','failed','refund_requested','refunded'], default: 'created' },
  // Provider earnings: 'held' after the ceremony until the family reviews (or the review window ends), then 'released' to the wallet
  payoutStatus: { type: String, enum: ['none','held','released'], default: 'none' },
  completedAt: Date, refundId: String, refundNote: String,
}, T);
paymentSchema.index({ gatewayOrderId: 1 });
paymentSchema.index({ providerId: 1, status: 1, payoutStatus: 1 });
export const Payment = model('Payment', paymentSchema);

export const Review = model('Review', new Schema({
  bookingId: { ...id('Booking'), unique: true }, userId: id('User'), providerId: id('Provider'), ceremonyId: id('Ceremony'),
  rating: { type: Number, min: 1, max: 5 }, comment: String, isHidden: { type: Boolean, default: false },
}, T));

export const Complaint = model('Complaint', new Schema({
  raisedBy: id('User'), raisedByRole: String, bookingId: id('Booking'), subject: String, description: String,
  status: { type: String, enum: ['open','in_review','resolved'], default: 'open' }, resolution: String,
}, T));

export const Withdrawal = model('Withdrawal', new Schema({
  providerId: id('Provider'), amount: Number,
  status: { type: String, enum: ['requested','paid','rejected'], default: 'requested' }, note: String,
}, T));

export const Contact = model('Contact', new Schema({
  name: String, email: String, phone: String, subject: String, message: String,
}, T));
