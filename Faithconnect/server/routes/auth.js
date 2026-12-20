import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { body } from 'express-validator';
import { User, Provider } from '../models/index.js';
import { protect, validate, wrap } from '../middleware/auth.js';
import { signAccess, signRefresh, sha } from '../utils/tokens.js';
import { rateLimit, str, isObjectId } from '../utils/security.js';

const r = Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, key: (req) => `${req.ip}|${String(req.body?.email || '').toLowerCase()}`, message: 'Too many login attempts. Try again in 15 minutes.' });
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, message: 'Too many accounts created from this network. Try again later.' });
const resetLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: 'Too many reset requests. Try again later.' });
const cookie = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 864e5 };

const issue = async (res, user) => {
  const refresh = signRefresh(user);
  await User.updateOne({ _id: user._id }, { refreshTokenHash: sha(refresh) });
  res.cookie('refreshToken', refresh, cookie);
  return { accessToken: signAccess(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } };
};

r.post('/register', registerLimit, [body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Enter your full name'), body('email').isEmail().withMessage('Enter a valid email'),
  body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be 8 to 128 characters'),
  body('phone').optional({ values: 'falsy' }).matches(/^[+\d][\d\s-]{6,14}$/).withMessage('Enter a valid phone number'),
  body('role').optional().isIn(['user', 'provider']), validate], wrap(async (req, res) => {
  const { name, email, password, phone, role = 'user' } = req.body;
  if (typeof email !== 'string') return res.status(422).json({ message: 'Enter a valid email' }); // admin role can never be self-assigned
  if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name, email, phone, role, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json(await issue(res, user));
}));

r.post('/login', loginLimit, [body('email').isEmail(), body('password').isString().notEmpty(), validate], wrap(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(req.body.password, user.passwordHash)))
    return res.status(401).json({ message: 'Incorrect email or password' });
  res.json(await issue(res, user));
}));

r.post('/refresh-token', wrap(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ message: 'No session' });
  try {
    const { id } = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(id).select('+refreshTokenHash');
    if (!user || !user.isActive || user.refreshTokenHash !== sha(token)) throw new Error();
    res.json(await issue(res, user));
  } catch { res.status(401).json({ message: 'Session expired' }); }
}));

r.post('/logout', wrap(async (req, res) => {
  const t = req.cookies.refreshToken;
  if (t) await User.updateOne({ refreshTokenHash: sha(t) }, { $unset: { refreshTokenHash: 1 } });
  res.clearCookie('refreshToken').json({ message: 'Logged out' });
}));

r.post('/forgot-password', resetLimit, [body('email').isEmail(), validate], wrap(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await User.updateOne({ _id: user._id }, { resetTokenHash: sha(token), resetTokenExpires: Date.now() + 36e5 });
    console.log(`[DEV] Reset link: ${process.env.CLIENT_URL}/reset-password?token=${token}`); // TODO: send via email provider
  }
  res.json({ message: 'If the email exists, a reset link has been sent' });
}));

r.post('/reset-password', resetLimit, [body('token').isString().notEmpty(), body('password').isString().isLength({ min: 8, max: 128 }), validate], wrap(async (req, res) => {
  const user = await User.findOne({ resetTokenHash: sha(req.body.token), resetTokenExpires: { $gt: Date.now() } });
  if (!user) return res.status(400).json({ message: 'Reset link is invalid or expired' });
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.resetTokenHash = undefined; user.resetTokenExpires = undefined; user.refreshTokenHash = undefined; // password change signs out other sessions
  await user.save();
  res.json({ message: 'Password updated' });
}));

r.get('/me', protect, wrap(async (req, res) => {
  const user = await User.findById(req.user.id);
  const provider = user.role === 'provider' ? await Provider.findOne({ userId: user._id }) : null;
  res.json({ user, provider });
}));

r.post('/addresses', protect, [body('line1').isString().trim().notEmpty().isLength({ max: 200 }), body('city').isString().trim().notEmpty().isLength({ max: 60 }),
  body('pinCode').matches(/^\d{6}$/).withMessage('Enter a valid 6-digit pin code'), validate], wrap(async (req, res) => {
  const { line1, city, pinCode } = req.body;
  const label = str(req.body.label, 40) || 'Home'; // whitelist fields: nothing else from the client is stored
  const u = await User.findById(req.user.id).select('addresses');
  if (u.addresses.length >= 10) return res.status(400).json({ message: 'You can save up to 10 addresses' });
  u.addresses.push({ label, line1, city, pinCode });
  await u.save();
  res.status(201).json(u.addresses);
}));
r.get('/addresses', protect, wrap(async (req, res) => res.json((await User.findById(req.user.id).select('addresses')).addresses)));
r.delete('/addresses/:addrId', protect, wrap(async (req, res) => {
  if (!isObjectId(req.params.addrId)) return res.status(400).json({ message: 'Invalid id' });
  await User.updateOne({ _id: req.user.id }, { $pull: { addresses: { _id: req.params.addrId } } });
  res.json({ message: 'Address removed' });
}));

export default r;
