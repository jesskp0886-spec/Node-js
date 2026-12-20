import { Router } from 'express';
import { body } from 'express-validator';
import { Booking, Ceremony, Slot, Provider, Review, Payment } from '../models/index.js';
import { protect, allow, wrap, validate, checkId } from '../middleware/auth.js';
import { otp4, bookingNo } from '../utils/tokens.js';
import { rateLimit, safeEqualStr, venueServed, OTP_MAX_ATTEMPTS, OTP_LOCK_MS, otpLockRemaining, str } from '../utils/security.js';
import { cleanVenue, today } from '../utils/validators.js';
import { releasePayment } from '../utils/payouts.js';
import { recomputeRating } from '../utils/ratings.js';

const PAY_WINDOW_MS = 15 * 60 * 1000;
const r = Router();
r.use(protect);
r.param('id', checkId);

const bookLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 20, key: (req) => req.user.id, message: 'Too many booking attempts. Please wait a few minutes.' });
const otpLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 30, key: (req) => req.user.id, message: 'Too many code attempts. Please wait a few minutes.' });

r.post('/', allow('user'), bookLimit, [
  body('ceremonyId').isMongoId(), body('slotId').isMongoId(), body('packageType').isIn(['officiant_only', 'with_materials']),
  body('notes').optional({ values: 'falsy' }).isString().isLength({ max: 500 }), validate,
], wrap(async (req, res) => {
  const { ceremonyId, slotId, packageType } = req.body;
  const venueResult = cleanVenue(req.body.venue);
  if (venueResult.error) return res.status(422).json({ message: venueResult.error });
  const venue = venueResult.value;

  // Moderation: only approved listings from verified officiants can be booked
  const c = await Ceremony.findOne({ _id: ceremonyId, approvalStatus: 'approved' });
  const prov = c && (await Provider.findOne({ _id: c.providerId, verificationStatus: 'approved' }));
  if (!c || !prov) return res.status(404).json({ message: 'This ceremony is not available for booking.' });
  const pkg = c.packages.find((p) => p.type === packageType);
  if (!pkg) return res.status(400).json({ message: 'Package not available' });
  if (!venueServed(prov, venue)) return res.status(422).json({ message: `${prov.displayName} does not serve pin code ${venue.pinCode}. Served areas: ${prov.servicePinCodes.join(', ')}.` });

  const candidate = await Slot.findOne({ _id: slotId, providerId: c.providerId });
  if (!candidate || candidate.date < today()) return res.status(400).json({ message: 'Choose an upcoming slot of this officiant.' });
  // Atomic slot lock: only one request can flip isBooked from false -> true
  const slot = await Slot.findOneAndUpdate({ _id: slotId, providerId: c.providerId, isBooked: false, isBlocked: false }, { isBooked: true });
  if (!slot) return res.status(409).json({ message: 'That slot was just taken. Pick another time.' });
  try {
    const b = await Booking.create({
      bookingNumber: bookingNo(), userId: req.user.id, providerId: c.providerId, ceremonyId, slotId,
      packageSnapshot: { ...pkg.toObject(), ceremonyTitle: c.title, materials: c.materialChecklist },
      materialsIncluded: packageType === 'with_materials', totalAmount: pkg.price, venue, notes: str(req.body.notes, 500),
      handoverOtp: otp4(), expiresAt: new Date(Date.now() + PAY_WINDOW_MS), // unpaid bookings are released by utils/sweeper.js
    });
    await Slot.updateOne({ _id: slotId }, { bookingId: b._id });
    res.status(201).json({ id: b._id, bookingNumber: b.bookingNumber, totalAmount: b.totalAmount, expiresAt: b.expiresAt });
  } catch (e) {
    await Slot.updateOne({ _id: slotId }, { isBooked: false, $unset: { bookingId: 1 } }); // never leave a slot locked without a booking
    throw e;
  }
}));

r.get('/my-bookings', wrap(async (req, res) => {
  res.json(await Booking.find({ userId: req.user.id }).populate('ceremonyId', 'title').populate('slotId').sort('-createdAt').limit(200));
}));

r.get('/:id', wrap(async (req, res) => {
  const prov = await Provider.findOne({ userId: req.user.id });
  const f = { _id: req.params.id, $or: [{ userId: req.user.id }, ...(prov ? [{ providerId: prov._id }] : []), ...(req.user.role === 'admin' ? [{}] : [])] };
  const b = await Booking.findOne(f).populate('slotId').populate('ceremonyId', 'title');
  if (!b) return res.status(404).json({ message: 'Booking not found' });
  const out = b.toObject();
  if (String(b.userId) === req.user.id && b.bookingStatus === 'confirmed') // customer reads OTP separately; never exposed to provider
    out.handoverOtp = (await Booking.findById(b._id).select('+handoverOtp')).handoverOtp;
  res.json(out);
}));

r.patch('/:id/cancel', allow('user'), wrap(async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, userId: req.user.id }).populate('slotId');
  if (!b || ['completed', 'cancelled'].includes(b.bookingStatus)) return res.status(400).json({ message: 'Cannot cancel this booking' });
  // Atomic status flip so a double click cannot cancel (and free the slot) twice
  const done = await Booking.updateOne({ _id: b._id, bookingStatus: { $in: ['pending_payment', 'confirmed'] } }, { bookingStatus: 'cancelled' });
  if (!done.modifiedCount) return res.status(400).json({ message: 'Cannot cancel this booking' });
  await Slot.updateOne({ _id: b.slotId._id, bookingId: b._id }, { isBooked: false, $unset: { bookingId: 1 } });
  // Paid bookings go to the Admin refund queue; unpaid orders are closed so a late payment cannot confirm them
  const queued = await Payment.updateMany({ bookingId: b._id, status: 'paid' }, { status: 'refund_requested', payoutStatus: 'none' });
  await Payment.updateMany({ bookingId: b._id, status: 'created' }, { status: 'failed' });
  res.json({ message: queued.modifiedCount ? 'Cancelled. Your refund has been requested and will be processed by our team.' : 'Cancelled.' });
}));

// Provider enters the 4-digit OTP shown to the family on arrival.
// Brute-force protection: attempts are counted atomically BEFORE the code is compared, so parallel
// guesses cannot beat the limit. After OTP_MAX_ATTEMPTS wrong codes the booking locks for OTP_LOCK_MS.
r.post('/:id/verify-otp', allow('provider'), otpLimit, [body('otp').matches(/^\d{4}$/).withMessage('Enter the 4-digit arrival code'), validate], wrap(async (req, res) => {
  const prov = await Provider.findOne({ userId: req.user.id });
  if (!prov) return res.status(404).json({ message: 'Confirmed booking not found' });
  const base = { _id: req.params.id, providerId: prov._id, bookingStatus: 'confirmed' };
  // lock window over: reset the counter
  await Booking.updateOne({ ...base, otpLockedUntil: { $lte: new Date() } }, { otpAttempts: 0, $unset: { otpLockedUntil: 1 } });
  const b = await Booking.findOneAndUpdate({ ...base, $or: [{ otpLockedUntil: null }, { otpLockedUntil: { $exists: false } }] }, { $inc: { otpAttempts: 1 } }, { new: true }).select('+handoverOtp +otpAttempts +otpLockedUntil');
  if (!b) {
    const locked = await Booking.findOne(base).select('+otpLockedUntil');
    if (!locked) return res.status(404).json({ message: 'Confirmed booking not found' });
    return res.status(429).json({ message: `Too many wrong codes. Try again in ${Math.ceil(otpLockRemaining(locked.otpLockedUntil) / 60000)} minute(s).` });
  }
  if (b.otpAttempts > OTP_MAX_ATTEMPTS) return res.status(429).json({ message: 'Too many wrong codes. Try again later.' });
  if (!safeEqualStr(b.handoverOtp, req.body.otp)) {
    if (b.otpAttempts >= OTP_MAX_ATTEMPTS) {
      await Booking.updateOne({ _id: b._id }, { otpLockedUntil: new Date(Date.now() + OTP_LOCK_MS) });
      return res.status(429).json({ message: `Incorrect code. Verification is locked for ${OTP_LOCK_MS / 60000} minutes.` });
    }
    return res.status(400).json({ message: `Incorrect code. ${OTP_MAX_ATTEMPTS - b.otpAttempts} attempt(s) left.` });
  }
  const done = await Booking.updateOne({ _id: b._id, bookingStatus: 'confirmed' }, { bookingStatus: 'completed', otpAttempts: 0 });
  if (!done.modifiedCount) return res.status(409).json({ message: 'Booking changed. Please refresh.' });
  // Earnings are HELD until the family reviews (or the review window ends), see utils/payouts.js
  await Payment.updateOne({ bookingId: b._id, status: 'paid' }, { payoutStatus: 'held', completedAt: new Date() });
  res.json({ message: 'Ceremony marked completed. Earnings are released after the family reviews.' });
}));

// Reviews router (mounted at /api/reviews)
const reviews = Router();
reviews.post('/', protect, allow('user'), [body('bookingId').isMongoId(), body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1 to 5').toInt(),
  body('comment').optional({ values: 'falsy' }).isString().isLength({ max: 1000 }), validate], wrap(async (req, res) => {
  const { bookingId, rating } = req.body, comment = str(req.body.comment, 1000);
  const b = await Booking.findOne({ _id: bookingId, userId: req.user.id, bookingStatus: 'completed' });
  if (!b) return res.status(400).json({ message: 'You can review after the ceremony is completed' });
  if (await Review.findOne({ bookingId })) return res.status(409).json({ message: 'Already reviewed' });
  let rev;
  try { rev = await Review.create({ bookingId, userId: req.user.id, providerId: b.providerId, ceremonyId: b.ceremonyId, rating, comment }); }
  catch (e) { if (e.code === 11000) return res.status(409).json({ message: 'Already reviewed' }); throw e; }
  await recomputeRating(b.providerId);
  await releasePayment(b._id); // review submitted: earnings become withdrawable
  res.status(201).json(rev);
}));
r.reviews = reviews;

export default r;
