import { Router } from 'express';
import { body } from 'express-validator';
import path from 'path';
import Razorpay from 'razorpay';
import { UPLOAD_DIR } from './provider.js';
import { User, Provider, Category, Ceremony, Booking, Payment, Complaint, Withdrawal, Review, Slot, RELIGIONS } from '../models/index.js';
import { protect, allow, wrap, validate, checkId } from '../middleware/auth.js';
import { escapeRegex, str } from '../utils/security.js';
import { recomputeRating } from '../utils/ratings.js';
import { releasePayment } from '../utils/payouts.js';

const r = Router();
r.use(protect, allow('admin'));
r.param('id', checkId);
const demo = () => process.env.DEMO_PAYMENTS !== 'false';
const rzp = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

r.get('/dashboard', wrap(async (req, res) => {
  const [users, providers, pending, bookings, rev, top, cities, refunds] = await Promise.all([
    User.countDocuments({ role: 'user' }), Provider.countDocuments({ verificationStatus: 'approved' }),
    Provider.countDocuments({ verificationStatus: 'pending' }), Booking.countDocuments(),
    Payment.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, gmv: { $sum: '$amount' }, commission: { $sum: '$commissionAmount' } } }]),
    Booking.aggregate([{ $group: { _id: '$ceremonyId', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 5 }]),
    Booking.aggregate([{ $match: { 'venue.city': { $exists: true, $ne: '' } } }, { $group: { _id: { $toLower: '$venue.city' }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 5 }]),
    Payment.countDocuments({ status: 'refund_requested' }),
  ]);
  const titles = Object.fromEntries((await Ceremony.find({ _id: { $in: top.map((t) => t._id) } }).select('title')).map((c) => [String(c._id), c.title]));
  res.json({ users, providers, pendingProviders: pending, bookings, gmv: rev[0]?.gmv || 0, commission: rev[0]?.commission || 0, pendingRefunds: refunds,
    topCeremonies: top.map((t) => ({ id: t._id, title: titles[String(t._id)] || 'Removed listing', n: t.n })), cityDemand: cities.map((c) => ({ city: c._id, n: c.n })) });
}));

r.get('/users', wrap(async (req, res) => {
  const q = str(req.query.q, 50);
  const f = q ? { $or: [{ name: new RegExp(escapeRegex(q), 'i') }, { email: new RegExp(escapeRegex(q), 'i') }] } : {};
  res.json(await User.find(f).sort('-createdAt').limit(100));
}));
r.patch('/users/:id/status', [body('isActive').isBoolean().withMessage('isActive must be true or false'), validate], wrap(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'User not found' });
  if (u.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be deactivated here' });
  u.isActive = req.body.isActive === true || req.body.isActive === 'true';
  if (!u.isActive) u.refreshTokenHash = undefined; // sign them out everywhere
  await u.save();
  res.json(u);
}));

r.get('/providers', wrap(async (req, res) => {
  const s = ['pending', 'approved', 'rejected', 'suspended'].includes(req.query.status) ? { verificationStatus: req.query.status } : {};
  res.json(await Provider.find(s).populate('userId', 'name email phone').sort('-createdAt').limit(300));
}));
r.patch('/providers/:id/verify', [body('status').isIn(['approved', 'rejected', 'suspended']).withMessage('Invalid status'), body('reason').optional({ values: 'falsy' }).isString().isLength({ max: 300 }), validate], wrap(async (req, res) => {
  const { status } = req.body;
  const upd = status === 'approved' ? { verificationStatus: status, $unset: { rejectionReason: 1 } } : { verificationStatus: status, rejectionReason: str(req.body.reason, 300) || '' };
  const p = await Provider.findByIdAndUpdate(req.params.id, upd, { new: true });
  if (!p) return res.status(404).json({ message: 'Officiant not found' });
  res.json(p);
}));

r.post('/categories', [body('religion').isIn(RELIGIONS).withMessage('Choose a valid faith'), body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Enter the ceremony name'),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 500 }), body('status').optional().isIn(['active', 'inactive']),
  body('defaultMaterialList').optional().isArray({ max: 60 }), body('_id').optional().isMongoId(), validate], wrap(async (req, res) => {
  // whitelist: only these fields are ever written
  const data = { religion: req.body.religion, name: str(req.body.name, 80), description: str(req.body.description, 500) ?? '' };
  if (req.body.status) data.status = req.body.status;
  if (req.body.defaultMaterialList) data.defaultMaterialList = req.body.defaultMaterialList.map((m) => ({ item: str(m?.item, 80), quantity: str(m?.quantity, 30) || '1' })).filter((m) => m.item);
  if (req.body._id) {
    const c = await Category.findByIdAndUpdate(req.body._id, data, { new: true });
    return c ? res.json(c) : res.status(404).json({ message: 'Category not found' });
  }
  const slug = (req.body.slug && str(req.body.slug, 120)) || `${data.religion}-${data.name}`.toLowerCase().replace(/\W+/g, '-');
  if (await Category.exists({ slug })) return res.status(409).json({ message: 'That ceremony already exists for this faith' });
  res.status(201).json(await Category.create({ ...data, slug }));
}));

r.get('/ceremonies', wrap(async (req, res) => {
  const s = ['pending', 'approved', 'unpublished'].includes(req.query.status) ? { approvalStatus: req.query.status } : {};
  res.json(await Ceremony.find(s).populate('providerId', 'displayName verificationStatus').sort('-createdAt').limit(300));
}));
r.patch('/ceremonies/:id/approve', [body('approve').optional().isBoolean(), validate], wrap(async (req, res) => {
  const status = req.body.approve === false || req.body.approve === 'false' ? 'unpublished' : 'approved';
  const c = await Ceremony.findByIdAndUpdate(req.params.id, { approvalStatus: status }, { new: true });
  if (!c) return res.status(404).json({ message: 'Ceremony not found' });
  res.json(c);
}));

r.get('/bookings', wrap(async (req, res) => res.json(await Booking.find().populate('userId', 'name').populate('providerId', 'displayName').sort('-createdAt').limit(200))));
r.get('/payments', wrap(async (req, res) => res.json(await Payment.find().populate('bookingId', 'bookingNumber').sort('-createdAt').limit(200))));

// Refund: calls Razorpay for real payments (demo payments are just marked), then reverses the booking, slot and provider earnings.
r.patch('/payments/:id/refund', wrap(async (req, res) => {
  const p = await Payment.findById(req.params.id);
  if (!p || !['paid', 'refund_requested'].includes(p.status)) return res.status(400).json({ message: 'This payment cannot be refunded' });
  let refundId = `demo_refund_${Date.now()}`;
  if (!demo() && !String(p.gatewayPaymentId || '').startsWith('demo_')) {
    try { refundId = (await rzp().payments.refund(p.gatewayPaymentId, { amount: Math.round(p.amount * 100), notes: { booking: String(p.bookingId) } })).id; }
    catch (e) { return res.status(502).json({ message: `Razorpay refund failed: ${e?.error?.description || e.message}` }); }
  }
  // Atomic flip so a double click cannot refund (or reverse earnings) twice
  const done = await Payment.findOneAndUpdate({ _id: p._id, status: { $in: ['paid', 'refund_requested'] } }, { status: 'refunded', refundId, payoutStatus: 'none', refundNote: str(req.body?.note, 200) }, { new: false });
  if (!done) return res.status(409).json({ message: 'Already refunded' });
  if (done.payoutStatus === 'released') await Provider.updateOne({ _id: p.providerId }, { $inc: { walletBalance: -(p.amount - p.commissionAmount) } }); // claw back earnings already credited
  const b = await Booking.findOneAndUpdate({ _id: p.bookingId }, { paymentStatus: 'refunded' });
  if (b && ['pending_payment', 'confirmed'].includes(b.bookingStatus)) {
    await Booking.updateOne({ _id: b._id }, { bookingStatus: 'cancelled' });
    await Slot.updateOne({ _id: b.slotId, bookingId: b._id }, { isBooked: false, $unset: { bookingId: 1 } });
  }
  res.json(await Payment.findById(p._id));
}));

r.get('/documents/:name', (req, res) => {
  const name = path.basename(req.params.name);
  res.sendFile(path.join(UPLOAD_DIR, name), (err) => err && res.status(404).json({ message: 'Document not found' }));
});
r.get('/withdrawals', wrap(async (req, res) => res.json(await Withdrawal.find().populate('providerId', 'displayName').sort('-createdAt').limit(200))));
r.get('/complaints', wrap(async (req, res) => res.json(await Complaint.find().populate('raisedBy', 'name email role').populate('bookingId', 'bookingNumber').sort('-createdAt').limit(200))));
r.patch('/complaints/:id', [body('status').isIn(['open', 'in_review', 'resolved']), body('resolution').optional({ values: 'falsy' }).isString().isLength({ max: 1000 }), validate], wrap(async (req, res) => {
  const c = await Complaint.findByIdAndUpdate(req.params.id, { status: req.body.status, resolution: str(req.body.resolution, 1000) }, { new: true });
  if (!c) return res.status(404).json({ message: 'Complaint not found' });
  if (c.status === 'resolved' && c.bookingId) await releasePayment(c.bookingId); // dispute closed: any held earnings that are ready can move on
  res.json(c);
}));

r.get('/reviews', wrap(async (req, res) => res.json(await Review.find().populate('userId', 'name').populate('providerId', 'displayName').sort('-createdAt').limit(200))));
r.patch('/reviews/:id/hide', [body('hidden').optional().isBoolean(), validate], wrap(async (req, res) => {
  const hidden = !(req.body.hidden === false || req.body.hidden === 'false');
  const rev = await Review.findByIdAndUpdate(req.params.id, { isHidden: hidden }, { new: true });
  if (!rev) return res.status(404).json({ message: 'Review not found' });
  await recomputeRating(rev.providerId); // hidden reviews no longer count toward the rating
  res.json(rev);
}));

r.patch('/withdrawals/:id', [body('status').isIn(['paid', 'rejected']), body('note').optional({ values: 'falsy' }).isString().isLength({ max: 300 }), validate], wrap(async (req, res) => {
  // Atomic claim of the request so it can be settled only once
  const w = await Withdrawal.findOneAndUpdate({ _id: req.params.id, status: 'requested' }, { status: req.body.status, note: str(req.body.note, 300) }, { new: true });
  if (!w) return res.status(404).json({ message: 'Request not found' });
  if (w.status === 'rejected') await Provider.updateOne({ _id: w.providerId }, { $inc: { walletBalance: w.amount } }); // return funds
  res.json(w);
}));

export default r;
