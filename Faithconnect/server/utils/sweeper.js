import { Booking, Slot, Payment } from '../models/index.js';
import { releaseDue } from './payouts.js';

// Database-driven (survives restarts and works with several server instances):
// cancels unpaid bookings past their expiry and frees the slot; releases earnings whose review window ended.
export async function expireUnpaidBookings() {
  const stale = await Booking.find({ bookingStatus: 'pending_payment', expiresAt: { $lte: new Date() } }).select('_id slotId').limit(200);
  for (const b of stale) {
    const r = await Booking.updateOne({ _id: b._id, bookingStatus: 'pending_payment' }, { bookingStatus: 'cancelled' });
    if (!r.modifiedCount) continue;
    await Slot.updateOne({ _id: b.slotId, bookingId: b._id }, { isBooked: false, $unset: { bookingId: 1 } });
    await Payment.updateMany({ bookingId: b._id, status: 'created' }, { status: 'failed' });
  }
  return stale.length;
}
export async function runSweep() {
  try { await expireUnpaidBookings(); await releaseDue(); } catch (e) { console.error('Sweep failed:', e.message); }
}
export function startSweeper(ms = 60000) { runSweep(); return setInterval(runSweep, ms).unref(); }
