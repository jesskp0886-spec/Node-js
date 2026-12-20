import { Router } from 'express';
import { body } from 'express-validator';
import { Booking, Complaint, Provider } from '../models/index.js';
import { protect, allow, wrap, validate } from '../middleware/auth.js';
import { rateLimit, str } from '../utils/security.js';

const r = Router();
r.use(protect, allow('user', 'provider'));
const limit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, key: (req) => req.user.id, message: 'You have raised several tickets already. Please try again later.' });

// Customers can raise a ticket on their own bookings, officiants on bookings they fulfil
r.post('/', limit, [body('subject').isString().trim().isLength({ min: 3, max: 150 }).withMessage('Add a short subject'),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }), body('bookingId').optional({ values: 'falsy' }).isMongoId(), validate], wrap(async (req, res) => {
  const { bookingId } = req.body;
  if (bookingId) {
    const prov = req.user.role === 'provider' ? await Provider.findOne({ userId: req.user.id }).select('_id') : null;
    const mine = await Booking.exists({ _id: bookingId, ...(prov ? { providerId: prov._id } : { userId: req.user.id }) });
    if (!mine) return res.status(400).json({ message: 'Booking not found' });
  }
  res.status(201).json(await Complaint.create({ raisedBy: req.user.id, raisedByRole: req.user.role, bookingId: bookingId || undefined, subject: str(req.body.subject, 150), description: str(req.body.description, 2000) }));
}));
r.get('/', wrap(async (req, res) => res.json(await Complaint.find({ raisedBy: req.user.id }).sort('-createdAt').limit(100))));
export default r;
