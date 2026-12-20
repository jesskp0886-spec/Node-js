import { Payment, Provider, Complaint } from '../models/index.js';
import { isReleasable } from './security.js';

export const REVIEW_WINDOW_DAYS = () => +process.env.REVIEW_WINDOW_DAYS || 7;

// Moves one booking's earnings (after commission) from "held" to the provider's withdrawable wallet.
// Exactly-once: the status flip is atomic. Skipped while a dispute on the booking is open.
export async function releasePayment(bookingId) {
  if (await Complaint.exists({ bookingId, status: { $ne: 'resolved' } })) return false;
  const pay = await Payment.findOneAndUpdate({ bookingId, status: 'paid', payoutStatus: 'held' }, { payoutStatus: 'released' });
  if (!pay) return false;
  await Provider.updateOne({ _id: pay.providerId }, { $inc: { walletBalance: pay.amount - pay.commissionAmount } });
  return true;
}

// Releases earnings whose review window has ended without a review (called lazily + by the sweeper).
export async function releaseDue(providerId) {
  const cutoff = new Date(Date.now() - REVIEW_WINDOW_DAYS() * 864e5);
  const f = { status: 'paid', payoutStatus: 'held', completedAt: { $lte: cutoff }, ...(providerId && { providerId }) };
  let n = 0;
  for (const p of await Payment.find(f).select('bookingId completedAt').limit(500))
    if (isReleasable(p.completedAt, REVIEW_WINDOW_DAYS()) && (await releasePayment(p.bookingId))) n++;
  return n;
}
