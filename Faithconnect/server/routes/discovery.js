import { Router } from 'express';
import { Category, Ceremony, Provider, Slot, Review, Contact } from '../models/index.js';
import { wrap } from '../middleware/auth.js';
import { escapeRegex, isObjectId, str, rateLimit, ONLINE_FAITH } from '../utils/security.js';
import { isDate, today } from '../utils/validators.js';

const r = Router();
const RELIGION_COUNT = 8;
const PUBLIC_PROVIDER = 'displayName ratingSummary languages experienceYears denominations servicePinCodes religion';
const exact = (v) => new RegExp(`^${escapeRegex(v)}$`, 'i');

// Moderation rule: only listings the Admin approved, from officiants the Admin verified, are ever public.
const approvedProviderIds = async (extra = {}) => (await Provider.find({ verificationStatus: 'approved', ...extra }).select('_id').lean()).map((p) => p._id);
const publicCeremony = async (id) => {
  if (!isObjectId(id)) return null;
  const c = await Ceremony.findOne({ _id: id, approvalStatus: 'approved' }).populate({ path: 'providerId', match: { verificationStatus: 'approved' }, select: PUBLIC_PROVIDER }).populate('categoryId', 'name');
  return c?.providerId ? c : null;
};

r.get('/categories', wrap(async (req, res) => {
  res.json(await Category.find({ status: 'active' }).sort('religion name'));
}));

// ?religion=&denomination=&language=&pinCode=&category=&minPrice=&maxPrice=&q=&sort=&page=&limit=
r.get('/ceremonies', wrap(async (req, res) => {
  const religion = str(req.query.religion), denomination = str(req.query.denomination), language = str(req.query.language), pinCode = str(req.query.pinCode, 6),
    category = str(req.query.category, 24), q = str(req.query.q, 60), sort = req.query.sort === 'price' ? 'price' : 'rating';
  const page = Math.max(1, parseInt(req.query.page) || 1), limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 100));
  const minPrice = Number(req.query.minPrice), maxPrice = Number(req.query.maxPrice);

  const pf = pinCode ? { $or: [{ servicePinCodes: pinCode }, { religion: ONLINE_FAITH }] } : {};
  const f = { approvalStatus: 'approved', providerId: { $in: await approvedProviderIds(pf) } };
  if (religion) f.religion = religion;
  if (denomination) f.denomination = exact(denomination);
  if (language) f.language = exact(language);
  if (category && isObjectId(category)) f.categoryId = category;
  if (q) f.title = new RegExp(escapeRegex(q), 'i');
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice))
    f['packages.price'] = { ...(Number.isFinite(minPrice) && { $gte: minPrice }), ...(Number.isFinite(maxPrice) && { $lte: maxPrice }) };

  const all = await Ceremony.find(f).populate('providerId', PUBLIC_PROVIDER).populate('categoryId', 'name').limit(1000).lean();
  const low = (c) => Math.min(...c.packages.map((p) => p.price));
  all.sort(sort === 'price' ? (a, b) => low(a) - low(b) : (a, b) => (b.providerId?.ratingSummary?.avg || 0) - (a.providerId?.ratingSummary?.avg || 0));
  res.json({ items: all.slice((page - 1) * limit, page * limit), page, total: all.length });
}));

// All approved ceremonies of the same type (same category), used to list every officiant who performs it
const siblings = async (c) => {
  const ids = await approvedProviderIds();
  return Ceremony.find({ approvalStatus: 'approved', providerId: { $in: ids }, ...(c.categoryId ? { categoryId: c.categoryId } : { religion: c.religion, title: c.title }) })
    .populate('providerId', PUBLIC_PROVIDER).lean();
};

r.get('/ceremonies/:id/officiants', wrap(async (req, res) => {
  const c = await publicCeremony(req.params.id);
  if (!c) return res.status(404).json({ message: 'Ceremony not found' });
  const list = (await siblings(c)).filter((x) => x.providerId);
  const out = await Promise.all(list.map(async (x) => ({
    ceremonyId: x._id, title: x.title, provider: x.providerId,
    minPrice: Math.min(...x.packages.map((p) => p.price)),
    slots: await Slot.find({ providerId: x.providerId._id, isBooked: false, isBlocked: false, date: { $gte: today() } }).sort('date startTime').limit(6).lean(),
  })));
  out.sort((a, b) => (b.provider.ratingSummary?.avg || 0) - (a.provider.ratingSummary?.avg || 0));
  res.json(out);
}));

r.get('/ceremonies/:id/reviews', wrap(async (req, res) => {
  const c = await publicCeremony(req.params.id);
  if (!c) return res.status(404).json({ message: 'Ceremony not found' });
  const ids = (await siblings(c)).map((x) => x._id);
  res.json(await Review.find({ ceremonyId: { $in: ids }, isHidden: false }).populate('userId', 'name').populate('providerId', 'displayName')
    .sort('-createdAt').limit(30));
}));

// Landing page data
r.get('/featured', wrap(async (req, res) => {
  const ok = { verificationStatus: 'approved' };
  const ids = await approvedProviderIds();
  const [officiants, reviews, nOff, nCer, nRev] = await Promise.all([
    Provider.find(ok).sort('-ratingSummary.avg -ratingSummary.count').limit(8).select('displayName religion experienceYears languages ratingSummary').lean(),
    Review.find({ rating: 5, isHidden: false, providerId: { $in: ids } }).sort('-createdAt').limit(9).populate('userId', 'name').populate('providerId', 'displayName religion').populate('ceremonyId', 'title').lean(),
    Provider.countDocuments(ok), Ceremony.countDocuments({ approvalStatus: 'approved', providerId: { $in: ids } }), Review.countDocuments({ isHidden: false, providerId: { $in: ids } }),
  ]);
  res.json({ officiants, reviews, stats: { officiants: nOff, ceremonies: nCer, reviews: nRev, faiths: RELIGION_COUNT } });
}));

const contactLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: 'You have sent several messages already. Please try again later.' });
r.post('/contact', contactLimit, wrap(async (req, res) => {
  const name = str(req.body.name, 80), email = str(req.body.email, 120), phone = str(req.body.phone, 20), subject = str(req.body.subject, 150), message = str(req.body.message, 2000);
  if (!name || !email || !message) return res.status(400).json({ message: 'Please fill in your name, email and message.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Please enter a valid email address.' });
  await Contact.create({ name, email, phone, subject, message });
  res.status(201).json({ message: 'Thank you! We have received your message and will reply soon.' });
}));

r.get('/ceremonies/:id', wrap(async (req, res) => {
  const c = await publicCeremony(req.params.id);
  if (!c) return res.status(404).json({ message: 'Ceremony not found' });
  res.json(c);
}));

r.get('/providers/:id/availability', wrap(async (req, res, next) => {
  if (!isObjectId(req.params.id)) return next();
  if (!(await Provider.exists({ _id: req.params.id, verificationStatus: 'approved' }))) return res.status(404).json({ message: 'Officiant not found' });
  const from = isDate(req.query.from) ? req.query.from : today(), to = isDate(req.query.to) ? req.query.to : undefined;
  const f = { providerId: req.params.id, isBooked: false, isBlocked: false, date: { $gte: from < today() ? today() : from, ...(to && { $lte: to }) } };
  res.json(await Slot.find(f).sort('date startTime').limit(300));
}));

r.get('/providers/:id', wrap(async (req, res, next) => {
  if (!isObjectId(req.params.id)) return next(); // lets /providers/profile etc. fall through
  const p = await Provider.findOne({ _id: req.params.id, verificationStatus: 'approved' }).select('-documents -walletBalance -rejectionReason -userId');
  if (!p) return res.status(404).json({ message: 'Officiant not found' });
  const reviews = await Review.find({ providerId: p._id, isHidden: false }).populate('userId', 'name').sort('-createdAt').limit(20);
  res.json({ provider: p, reviews });
}));

export default r;
