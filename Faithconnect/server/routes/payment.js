import { Router } from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { body } from 'express-validator';
import { Booking, Payment, Slot } from '../models/index.js';
import { protect, allow, wrap, validate } from '../middleware/auth.js';
import { rateLimit, safeEqualStr as safeEqStr } from '../utils/security.js';

const r = Router();
const demo = () => process.env.DEMO_PAYMENTS !== 'false'; // demo checkout by default: no real money moves
const rzp = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
const hmac = (data, secret) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const safeEq = (a, b) => safeEqStr(String(a), String(b));
const payLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 30, key: (req) => req.user?.id || req.ip, message: 'Too many payment attempts. Please wait a few minutes.' });

// Marks booking paid exactly once (verify and webhook share this)
async function confirm(orderId, paymentId) {
  const pay = await Payment.findOneAndUpdate({ gatewayOrderId: orderId, status: 'created' }, { status: 'paid', gatewayPaymentId: paymentId });
  if (!pay) return false;
  const live = await Booking.findOneAndUpdate({ _id: pay.bookingId, bookingStatus: 'pending_payment' }, { bookingStatus: 'confirmed', paymentStatus: 'paid' });
  if (live) return true;
  // The booking expired or was cancelled before the money arrived. Try to take the slot back; if it is gone, queue a refund.
  const old = await Booking.findById(pay.bookingId);
  const slot = old && old.bookingStatus === 'cancelled' && (await Slot.findOneAndUpdate({ _id: old.slotId, isBooked: false, isBlocked: false }, { isBooked: true, bookingId: old._id }));
  if (slot) { await Booking.updateOne({ _id: old._id }, { bookingStatus: 'confirmed', paymentStatus: 'paid' }); return true; }
  await Payment.updateOne({ _id: pay._id }, { status: 'refund_requested', refundNote: 'Paid after the booking expired and the slot was no longer free' });
  return false;
}

r.post('/create-order', protect, allow('user'), payLimit, [body('bookingId').isMongoId(), validate], wrap(async (req, res) => {
  const b = await Booking.findOne({ _id: req.body.bookingId, userId: req.user.id, bookingStatus: 'pending_payment' });
  if (!b) return res.status(400).json({ message: 'Booking is no longer payable. Please book again.' });
  await Payment.updateMany({ bookingId: b._id, status: 'created' }, { status: 'failed' }); // one open order per booking
  const commission = Math.round((b.totalAmount * (+process.env.COMMISSION_PERCENT || 12)) / 100);
  if (demo()) {
    const orderId = `demo_order_${Date.now()}_${b.bookingNumber}`;
    await Payment.create({ bookingId: b._id, userId: b.userId, providerId: b.providerId, gatewayOrderId: orderId, amount: b.totalAmount, commissionAmount: commission });
    return res.json({ demo: true, orderId, amount: b.totalAmount * 100, currency: 'INR' });
  }
  const order = await rzp().orders.create({ amount: b.totalAmount * 100, currency: 'INR', receipt: b.bookingNumber });
  await Payment.create({ bookingId: b._id, userId: b.userId, providerId: b.providerId, gatewayOrderId: order.id, amount: b.totalAmount, commissionAmount: commission });
  res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
}));

// Demo checkout: confirms the booking without any real payment
r.post('/demo-pay', protect, allow('user'), payLimit, [body('orderId').isString().notEmpty(), validate], wrap(async (req, res) => {
  if (!demo()) return res.status(403).json({ message: 'Demo payments are switched off' });
  const pay = await Payment.findOne({ gatewayOrderId: req.body.orderId, userId: req.user.id, status: 'created' });
  if (!pay) return res.status(400).json({ message: 'Demo order not found or already paid' });
  const ok = await confirm(pay.gatewayOrderId, `demo_pay_${Date.now()}`);
  if (!ok) return res.status(409).json({ message: 'This booking expired. Any payment will be refunded.' });
  res.json({ message: 'Demo payment successful. Booking confirmed.' });
}));

r.post('/verify', protect, allow('user'), payLimit, wrap(async (req, res) => {
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = req.body;
  if ([o, p, s].some((x) => typeof x !== 'string' || !x) || !safeEq(hmac(`${o}|${p}`, process.env.RAZORPAY_KEY_SECRET), s))
    return res.status(400).json({ message: 'Payment verification failed' });
  if (!(await Payment.exists({ gatewayOrderId: o, userId: req.user.id }))) return res.status(404).json({ message: 'Order not found' }); // the order must belong to the caller
  const ok = await confirm(o, p);
  if (!ok && !(await Payment.exists({ gatewayOrderId: o, status: 'paid' }))) return res.status(409).json({ message: 'This booking expired. Your payment will be refunded.' });
  res.json({ message: 'Booking confirmed' });
}));

r.post('/webhook', wrap(async (req, res) => {
  const sig = req.headers['x-razorpay-signature'] || '';
  if (demo() || !process.env.RAZORPAY_WEBHOOK_SECRET || !Buffer.isBuffer(req.body) || !safeEq(hmac(req.body, process.env.RAZORPAY_WEBHOOK_SECRET), sig)) return res.status(400).end();
  let evt; try { evt = JSON.parse(req.body); } catch { return res.status(400).end(); }
  const e = evt.payload?.payment?.entity;
  if (!e?.order_id) return res.json({ received: true });
  if (evt.event === 'payment.captured' || evt.event === 'order.paid') await confirm(e.order_id, e.id);
  if (evt.event === 'payment.failed') await Payment.updateOne({ gatewayOrderId: e.order_id, status: 'created' }, { status: 'failed' });
  res.json({ received: true });
}));

export default r;
