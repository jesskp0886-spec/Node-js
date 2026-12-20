import { Router } from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Provider, Ceremony, Slot, Booking, Payment, Withdrawal, Category, RELIGIONS } from '../models/index.js';
import { protect, allow, withProvider, wrap, validate, checkId } from '../middleware/auth.js';
import { toList, toPins, isPin, cleanPackages, cleanMaterials, cleanSlots, isDate, today } from '../utils/validators.js';
import { str, rateLimit } from '../utils/security.js';
import { releaseDue, REVIEW_WINDOW_DAYS } from '../utils/payouts.js';

export const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const r = Router();
r.param('id', checkId);

// KYC uploads: PDF/JPG/PNG only, 5 MB each. The stored name and extension are generated from the verified mime type, never from the client.
const EXT = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
const upload = multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (q, f, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${EXT[f.mimetype]}`) }),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (q, f, cb) => (EXT[f.mimetype] ? cb(null, true) : cb(Object.assign(new Error('Only PDF, JPG or PNG documents are allowed'), { status: 400 }))),
}); // NOTE: swap for S3/Cloudinary in production
const auth = [protect, allow('provider')];
const kycLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, key: (req) => req.user?.id || req.ip, message: 'Too many submissions. Try again later.' });
const money = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, key: (req) => req.user?.id || req.ip, message: 'Too many payout requests. Try again later.' });

const profileRules = (required) => {
  const f = (name) => (required ? body(name) : body(name).optional());
  return [
    f('displayName').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Enter the name families will see'),
    f('experienceYears').isInt({ min: 0, max: 80 }).withMessage('Years of experience must be 0 to 80').toInt(),
    f('languages').custom((v) => toList(v).length > 0).withMessage('Add at least one language'),
    f('servicePinCodes').custom((v) => { const l = toPins(v); return l.length > 0 && l.every(isPin); }).withMessage('Service pin codes must be 6-digit numbers, comma separated'),
  ];
};

r.post('/register', auth, kycLimit, upload.array('documents', 6), [
  ...profileRules(true), body('religion').isIn(RELIGIONS).withMessage('Choose your faith / tradition'),
  body('documents').custom((v, { req }) => (req.files || []).length > 0).withMessage('Upload your ID proof and certificates'), validate,
], wrap(async (req, res) => {
  const existing = await Provider.findOne({ userId: req.user.id });
  if (existing && existing.verificationStatus !== 'rejected') {
    for (const f of req.files) fs.unlink(f.path, () => {});
    return res.status(409).json({ message: 'Already submitted' });
  }
  const data = {
    displayName: req.body.displayName, religion: req.body.religion, experienceYears: req.body.experienceYears,
    denominations: toList(req.body.denominations), languages: toList(req.body.languages), servicePinCodes: toPins(req.body.servicePinCodes),
    documents: req.files.map((f) => ({ type: f.fieldname, url: '/uploads/' + f.filename })),
  };
  // A rejected officiant may re-apply with corrected details; it goes back to the Admin queue
  const p = existing
    ? await Provider.findByIdAndUpdate(existing._id, { ...data, verificationStatus: 'pending', $unset: { rejectionReason: 1 } }, { new: true })
    : await Provider.create({ userId: req.user.id, ...data });
  res.status(201).json(p);
}));

r.get('/profile', auth, withProvider(false), (req, res) => res.json(req.provider));
r.put('/profile', auth, withProvider(false), profileRules(false), validate, wrap(async (req, res) => {
  const { displayName, experienceYears } = req.body;
  if (displayName !== undefined) req.provider.displayName = displayName;
  if (experienceYears !== undefined) req.provider.experienceYears = experienceYears;
  if (req.body.denominations !== undefined) req.provider.denominations = toList(req.body.denominations);
  if (req.body.languages !== undefined) req.provider.languages = toList(req.body.languages);
  if (req.body.servicePinCodes !== undefined) req.provider.servicePinCodes = toPins(req.body.servicePinCodes);
  res.json(await req.provider.save()); // religion, verification and wallet can never be changed from here
}));

r.get('/dashboard', auth, withProvider(false), wrap(async (req, res) => {
  await releaseDue(req.provider._id);
  const pid = req.provider._id;
  const [upcoming, completed, earned, held, fresh] = await Promise.all([
    Booking.countDocuments({ providerId: pid, bookingStatus: 'confirmed' }),
    Booking.countDocuments({ providerId: pid, bookingStatus: 'completed' }),
    Payment.aggregate([{ $match: { providerId: pid, status: 'paid' } }, { $group: { _id: null, gross: { $sum: '$amount' }, fees: { $sum: '$commissionAmount' } } }]),
    Payment.aggregate([{ $match: { providerId: pid, status: 'paid', payoutStatus: 'held' } }, { $group: { _id: null, net: { $sum: { $subtract: ['$amount', '$commissionAmount'] } } } }]),
    Provider.findById(pid).select('walletBalance'),
  ]);
  res.json({ status: req.provider.verificationStatus, rejectionReason: req.provider.rejectionReason, rating: req.provider.ratingSummary, upcoming, completed,
    gross: earned[0]?.gross || 0, commission: earned[0]?.fees || 0, balance: fresh.walletBalance, pending: held[0]?.net || 0 });
}));

r.get('/ceremonies', auth, withProvider(false), wrap(async (req, res) => res.json(await Ceremony.find({ providerId: req.provider._id }).sort('-createdAt'))));

const listingRules = (create) => [
  (create ? body('title') : body('title').optional()).isString().trim().isLength({ min: 3, max: 120 }).withMessage('Give the listing a title (3 to 120 characters)'),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
  body('denomination').optional({ values: 'falsy' }).isString().isLength({ max: 60 }),
  ...(create ? [body('categoryId').isMongoId().withMessage('Choose a ceremony type')] : []),
];
const fromBody = (req) => {
  const out = {};
  if (req.body.title !== undefined) out.title = str(req.body.title, 120);
  if (req.body.description !== undefined) out.description = str(req.body.description, 2000) ?? '';
  if (req.body.denomination !== undefined) out.denomination = str(req.body.denomination, 60) ?? '';
  if (req.body.language !== undefined) out.language = toList(req.body.language);
  if (req.body.packages !== undefined) { const p = cleanPackages(req.body.packages); if (p.error) return { error: p.error }; out.packages = p.value; }
  if (req.body.materialChecklist !== undefined) { const m = cleanMaterials(req.body.materialChecklist); if (m.error) return { error: m.error }; out.materialChecklist = m.value; }
  return { value: out };
};

r.post('/ceremonies', auth, withProvider(), listingRules(true), validate, wrap(async (req, res) => {
  const cat = await Category.findOne({ _id: req.body.categoryId, status: 'active' });
  if (!cat) return res.status(400).json({ message: 'Choose a valid category' });
  if (cat.religion !== req.provider.religion) return res.status(400).json({ message: 'You can only list ceremonies of your own tradition' });
  const d = fromBody(req);
  if (d.error) return res.status(422).json({ message: d.error });
  if (!d.value.packages) return res.status(422).json({ message: 'Add at least one package' });
  const c = await Ceremony.create({
    ...d.value, providerId: req.provider._id, categoryId: cat._id, religion: cat.religion, // religion comes from the category, never from the client
    materialChecklist: d.value.materialChecklist?.length ? d.value.materialChecklist : cat.defaultMaterialList,
  });
  res.status(201).json(c); // starts as 'pending' until Admin approves
}));

r.put('/ceremonies/:id', auth, withProvider(), listingRules(false), validate, wrap(async (req, res) => {
  const c = await Ceremony.findOne({ _id: req.params.id, providerId: req.provider._id }); // ownership check
  if (!c) return res.status(404).json({ message: 'Ceremony not found' });
  const d = fromBody(req);
  if (d.error) return res.status(422).json({ message: d.error });
  Object.assign(c, d.value);
  c.approvalStatus = 'pending'; // edits are re-moderated
  res.json(await c.save());
}));

// body: { slots: [{date:'2026-12-25', startTime:'10:00', endTime:'12:00'}], blockDates: ['2026-12-31'], unblockDates: [...] }
r.put('/availability', auth, withProvider(), wrap(async (req, res) => {
  const pid = req.provider._id;
  const s = cleanSlots(req.body.slots ?? []);
  if (s.error) return res.status(422).json({ message: s.error });
  const dates = (v) => (Array.isArray(v) ? v : []).filter(isDate).filter((d) => d >= today()).slice(0, 60);
  const block = dates(req.body.blockDates), unblock = dates(req.body.unblockDates);
  if (s.value.length) await Slot.bulkWrite(s.value.map((x) => ({
    updateOne: { filter: { providerId: pid, date: x.date, startTime: x.startTime }, update: { $setOnInsert: { ...x, providerId: pid } }, upsert: true },
  })));
  if (block.length) await Slot.updateMany({ providerId: pid, date: { $in: block }, isBooked: false }, { isBlocked: true });
  if (unblock.length) await Slot.updateMany({ providerId: pid, date: { $in: unblock }, isBlocked: true }, { isBlocked: false });
  res.json({ message: 'Availability updated' });
}));

r.get('/bookings', auth, withProvider(false), wrap(async (req, res) => {
  const okStatus = ['pending_payment', 'confirmed', 'completed', 'cancelled'];
  const f = { providerId: req.provider._id, ...(okStatus.includes(req.query.status) && { bookingStatus: req.query.status }) };
  res.json(await Booking.find(f).populate('userId', 'name phone').populate('ceremonyId', 'title').populate('slotId').sort('-createdAt').limit(200));
}));

r.get('/earnings', auth, withProvider(false), wrap(async (req, res) => {
  await releaseDue(req.provider._id);
  const [payments, withdrawals, fresh] = await Promise.all([
    Payment.find({ providerId: req.provider._id, status: { $in: ['paid', 'refund_requested', 'refunded'] } }).populate('bookingId', 'bookingNumber').sort('-createdAt').limit(100),
    Withdrawal.find({ providerId: req.provider._id }).sort('-createdAt').limit(100),
    Provider.findById(req.provider._id).select('walletBalance'),
  ]);
  res.json({ balance: fresh.walletBalance, reviewWindowDays: REVIEW_WINDOW_DAYS(), payments, withdrawals });
}));

r.post('/withdrawals', auth, money, withProvider(), [body('amount').isFloat({ min: 1, max: 10000000 }).withMessage('Enter a payout amount of at least ₹1').toFloat(), validate], wrap(async (req, res) => {
  await releaseDue(req.provider._id);
  const amount = Math.round(req.body.amount * 100) / 100;
  // Atomic debit: succeeds only if the withdrawable balance still covers the amount
  const p = await Provider.findOneAndUpdate({ _id: req.provider._id, walletBalance: { $gte: amount } }, { $inc: { walletBalance: -amount } });
  if (!p) return res.status(400).json({ message: 'Amount exceeds your withdrawable balance' });
  res.status(201).json(await Withdrawal.create({ providerId: p._id, amount }));
}));

export default r;
