import jwt from 'jsonwebtoken';
import fs from 'fs';
import { validationResult } from 'express-validator';
import { Provider, User } from '../models/index.js';
import { isObjectId } from '../utils/security.js';

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Responds 422 on validation errors and deletes any files multer already saved for this request.
export const validate = (req, res, next) => {
  const e = validationResult(req);
  if (e.isEmpty()) return next();
  for (const f of req.files || []) fs.unlink(f.path, () => {});
  res.status(422).json({ message: e.array()[0].msg || 'Validation failed', errors: e.array() });
};

// router.param('id', checkId): rejects malformed ids before they reach the database
export const checkId = (req, res, next, v) => (isObjectId(v) ? next() : res.status(400).json({ message: 'Invalid id' }));

// Verifies the access token, then re-reads role/active state from the database so that
// deactivated users and role changes take effect immediately (not after the 15-minute token expiry).
export const protect = wrap(async (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return res.status(401).json({ message: 'Login required' });
  let payload;
  try { payload = jwt.verify(h.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] }); }
  catch { return res.status(401).json({ message: 'Session expired' }); }
  const u = await User.findById(payload.id).select('role isActive');
  if (!u || !u.isActive) return res.status(401).json({ message: 'Account unavailable' });
  req.user = { id: String(u._id), role: u.role };
  next();
});

export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Not allowed' });

// Loads provider profile; optionally requires admin approval
export const withProvider = (requireApproved = true) => wrap(async (req, res, next) => {
  const p = await Provider.findOne({ userId: req.user.id });
  if (!p) return res.status(404).json({ message: 'Provider profile not found' });
  if (requireApproved && p.verificationStatus !== 'approved')
    return res.status(403).json({ message: 'Your profile is awaiting verification' });
  req.provider = p; next();
});
