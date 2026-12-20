import dns from 'node:dns';
// Creates the religions/ceremony categories from the blueprint and the first Admin account.
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Category, User, Provider, Ceremony, Slot, Review } from '../models/index.js';
import { recomputeRating } from './ratings.js';
import { validateEnv } from './env.js';

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));
const problems = validateEnv(process.env);
if (problems.length) { console.error('Fix your server/.env first:\n - ' + problems.join('\n - ')); process.exit(1); }

const TABLE = {
  Hinduism: ['Griha Pravesh', 'Satyanarayan Katha', 'Havan', 'Vivah', 'Namkaran', 'Vastu Shanti', 'Shraddh'],
  Islam: ['Nikah (Marriage)', 'Dua-e-Khair (House Blessing)', 'Aqiqah (Naming)', 'Quran Khwani', 'Fatiha / Memorial Prayers'],
  Christianity: ['House Blessing', 'Baptism / Christening', 'Wedding Ceremony', 'Thanksgiving Prayer', 'Memorial / Funeral Service'],
  Sikhism: ['Anand Karaj', 'Sukhmani Sahib Path', 'Akhand Path', 'Naam Karan', 'Ardas for New Home/Business'],
  Jainism: ['Navkar Mantra Jaap', 'Snatra Puja', 'Griha Pravesh', 'Paryushan Special Rituals', 'Vidhi'],
  Buddhism: ['House/Office Blessing', 'Paritta Chanting', 'Naming Ceremony', 'Memorial & Peace Prayers'],
  Zoroastrianism: ['Jashan Ceremony', 'Navjote', 'Wedding Blessing', 'Memorial Prayers'],
  'Online / Virtual Services': ['Live video-assisted prayers', 'Blessings', 'Spiritual counselling'],
};

await mongoose.connect(process.env.MONGO_URI);
for (const [religion, names] of Object.entries(TABLE))
  for (const name of names) {
    const slug = `${religion}-${name}`.toLowerCase().replace(/\W+/g, '-');
    await Category.updateOne({ slug }, { $setOnInsert: { religion, name, slug, defaultMaterialList: [] } }, { upsert: true });
  }
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!(await User.findOne({ email: ADMIN_EMAIL })))
  await User.create({ name: 'Admin', email: ADMIN_EMAIL, role: 'admin', passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12) });
console.log('Seeded categories and admin account.');
if (process.env.NODE_ENV === 'production') { console.log('Production mode: demo data skipped.'); process.exit(0); }

// ---------- Demo data: officiants, ceremonies, open slots and reviews (safe to re-run) ----------
const DEMO_PASSWORD = 'Demo@1234';
// An old text index in the database treats the "language" field as a language override and rejects arrays. Drop it.
try {
  for (const ix of await Ceremony.collection.indexes())
    if (Object.values(ix.key).includes('text')) { await Ceremony.collection.dropIndex(ix.name); console.log('Dropped old text index:', ix.name); }
} catch (e) { /* collection may not exist yet */ }

// [name, religion, denominations, languages, years, [avg rating, count], optional email, optional specific ceremonies]
const DEMO = [
  ['Pandit Ramesh Sharma', 'Hinduism', ['Vaishnav', 'Smarta'], ['Hindi', 'Gujarati', 'Sanskrit'], 18, [4.9, 132], 'pandit.ramesh@demo.com', [
    ['Griha Pravesh', 'Griha Pravesh Puja with Vastu Havan', 2500, 5500, ['Kalash', 'Coconut', 'Mango leaves', 'Ghee & havan samagri', 'Flowers']],
    ['Satyanarayan Katha', 'Satyanarayan Katha and Aarti', 2100, 4500, ['Chowki', 'Panchamrit', 'Banana leaves', 'Prasad flour', 'Tulsi']]]],
  ['Pandit Suresh Trivedi', 'Hinduism', ['Smarta'], ['Gujarati', 'Hindi'], 12, [4.7, 64]],
  ['Acharya Dinesh Pathak', 'Hinduism', ['Shaiva', 'Vaishnav'], ['Hindi', 'Sanskrit', 'English'], 25, [4.9, 88]],
  ['Imam Abdul Rahman', 'Islam', ['Sunni'], ['Urdu', 'Gujarati', 'Arabic'], 14, [4.8, 96], 'imam.abdul@demo.com', [
    ['Nikah (Marriage)', 'Nikah Ceremony with Khutbah', 3000, 3000, ['Two witnesses', 'Mehr details', 'Marriage register']],
    ['Quran Khwani', 'Quran Khwani at Home', 1500, 2500, ['Clean prayer mats', 'Rehal (stands)', 'Attar', 'Dates for tabarruk']]]],
  ['Maulana Yusuf Patel', 'Islam', ['Sunni', 'Deobandi'], ['Urdu', 'Gujarati'], 17, [4.8, 71]],
  ['Qari Imran Sheikh', 'Islam', ['Sunni'], ['Arabic', 'Urdu', 'Hindi'], 9, [4.7, 45]],
  ['Pastor Joseph D\u2019Souza', 'Christianity', ['Catholic', 'Protestant'], ['English', 'Gujarati', 'Hindi'], 11, [4.7, 58], 'pastor.joseph@demo.com', [
    ['House Blessing', 'House Blessing and Prayer', 1800, 2800, ['Holy water', 'Candles', 'Bible reading table']],
    ['Baptism / Christening', 'Baptism Service for Children', 2500, 4000, ['Baptismal font', 'White gown', 'Candle', 'Certificate']]]],
  ['Father Thomas Fernandes', 'Christianity', ['Catholic'], ['English', 'Konkani', 'Hindi'], 20, [4.8, 62]],
  ['Pastor Daniel Christian', 'Christianity', ['Protestant'], ['Gujarati', 'Hindi', 'English'], 8, [4.6, 39]],
  ['Giani Harpreet Singh', 'Sikhism', ['Khalsa'], ['Punjabi', 'Hindi', 'English'], 20, [4.9, 141], 'giani.harpreet@demo.com', [
    ['Anand Karaj', 'Anand Karaj Wedding Ceremony', 5100, 8100, ['Palki Sahib', 'Rumala', 'Karah Prasad', 'Phulkari / Palla', 'Flowers']],
    ['Sukhmani Sahib Path', 'Sukhmani Sahib Path at Home', 1100, 2100, ['Chaur Sahib', 'Rumala', 'Karah Prasad']]]],
  ['Bhai Gurmeet Singh', 'Sikhism', ['Khalsa'], ['Punjabi', 'Hindi'], 15, [4.8, 77]],
  ['Giani Amarjeet Singh', 'Sikhism', ['Khalsa', 'Namdhari'], ['Punjabi', 'Hindi', 'English'], 12, [4.7, 52]],
  ['Pandit Mahavir Jain', 'Jainism', ['Shwetambar', 'Digambar'], ['Gujarati', 'Hindi', 'Prakrit'], 16, [4.8, 74], 'pandit.mahavir@demo.com', [
    ['Navkar Mantra Jaap', 'Navkar Mantra Jaap (108 rounds)', 1500, 2500, ['Mala', 'White cloth', 'Dhoop', 'Sandalwood']],
    ['Snatra Puja', 'Snatra Puja with Abhishek', 2100, 3600, ['Kesar', 'Panchamrit', 'Akshat rice', 'Flowers']]]],
  ['Acharya Kirti Shah', 'Jainism', ['Shwetambar'], ['Gujarati', 'Hindi'], 21, [4.9, 58]],
  ['Pandit Nilesh Doshi', 'Jainism', ['Digambar'], ['Hindi', 'Gujarati', 'English'], 10, [4.6, 33]],
  ['Bhante Ananda', 'Buddhism', ['Theravada'], ['Pali', 'Hindi', 'English'], 22, [5.0, 49], 'bhante.ananda@demo.com', [
    ['House/Office Blessing', 'House and Office Blessing', 1500, 2500, ['Incense', 'Candles', 'Flowers', 'Clean water bowl']],
    ['Paritta Chanting', 'Paritta Chanting for Peace', 1200, 2000, ['Sacred thread', 'Incense', 'Candles']]]],
  ['Bhikkhu Sumedho', 'Buddhism', ['Theravada'], ['Pali', 'English'], 18, [4.8, 41]],
  ['Lama Tenzin Dorje', 'Buddhism', ['Mahayana', 'Tibetan'], ['Tibetan', 'Hindi', 'English'], 14, [4.7, 36]],
  ['Dastur Cyrus Mehta', 'Zoroastrianism', ['Parsi'], ['Gujarati', 'English', 'Avestan'], 25, [4.9, 37], 'dastur.cyrus@demo.com', [
    ['Jashan Ceremony', 'Jashan Thanksgiving Ceremony', 3500, 5500, ['Afarganyu (fire vase)', 'Sandalwood', 'Fruit', 'Flowers', 'Milk & water']],
    ['Navjote', 'Navjote Initiation Ceremony', 4500, 7500, ['Sudreh & Kusti', 'Sandalwood', 'Coconut', 'Rice & rosewater']]]],
  ['Ervad Farhad Irani', 'Zoroastrianism', ['Parsi'], ['Gujarati', 'English'], 13, [4.8, 29]],
  ['Ervad Rustom Bharucha', 'Zoroastrianism', ['Irani', 'Parsi'], ['Gujarati', 'English'], 19, [4.9, 34]],
  ['Acharya Meera Joshi', 'Online / Virtual Services', [], ['English', 'Hindi', 'Gujarati'], 9, [4.6, 83], 'acharya.meera@demo.com', [
    ['Live video-assisted prayers', 'Live Video Puja with Sankalp', 900, 900, ['Stable internet', 'Small lamp', 'Flowers (optional)']],
    ['Spiritual counselling', 'One-on-one Spiritual Counselling', 700, 700, ['Quiet room', 'Notebook']]]],
  ['Swami Prakash Anand', 'Online / Virtual Services', [], ['Hindi', 'English'], 15, [4.7, 90]],
  ['Dr. Anjali Rao', 'Online / Virtual Services', [], ['English', 'Gujarati', 'Hindi'], 7, [4.6, 55]],
];
const REVIEWERS = ['Aarav Mehta', 'Priya Desai', 'Rohan Patel', 'Neha Shah', 'Karan Joshi', 'Sneha Kulkarni', 'Vikram Singh', 'Anita Nair'];
const COMMENTS = {
  5: ['{o} conducted the {c} beautifully. Arrived on time and explained every step to our family.',
      'Very knowledgeable and calm. The materials list was accurate, so we were fully prepared for the {c}.',
      'Highly recommended for the {c}. Our elders were very happy and the whole house felt blessed.',
      'Smooth booking and a wonderful ceremony. {o} was warm, patient and respectful. We will book again.'],
  4: ['Good experience overall, the {c} went well. The start was slightly late, but the ceremony was worth the wait.',
      'Well organised and respectful. {o} answered all our questions about the {c}. A little more notice on materials would help.'],
};
const ymd = (d) => d.toISOString().slice(0, 10);
const SLOT_SETS = [[['09:00', '11:00'], ['12:00', '14:00'], ['16:00', '18:00']], [['07:00', '09:00'], ['10:00', '12:00'], ['15:00', '17:00']], [['08:00', '10:00'], ['11:00', '13:00'], ['17:00', '19:00']]];
const hash = await bcrypt.hash(DEMO_PASSWORD, 12);

const reviewers = [];
for (let i = 0; i < REVIEWERS.length; i++) {
  const email = `reviewer${i + 1}@demo.com`;
  reviewers.push((await User.findOne({ email })) || (await User.create({ name: REVIEWERS[i], email, role: 'user', passwordHash: hash })));
}

let idx = 0;
for (const [name, religion, denoms, langs, yrs, rating, email0, specific] of DEMO) {
  idx++;
  const email = email0 || name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '') + '@demo.com';
  const u = (await User.findOne({ email })) || (await User.create({ name, email, role: 'provider', phone: '9825000000', passwordHash: hash }));
  const prov = await Provider.findOneAndUpdate({ userId: u._id }, { $set: {
    displayName: name, religion, denominations: denoms, languages: langs, experienceYears: yrs,
    servicePinCodes: ['395001', '395003', '395007', '395009'], verificationStatus: 'approved' } }, { upsert: true, new: true, setDefaultsOnInsert: true });

  const mk = (title, desc, p1, p2, items, categoryId) => Ceremony.updateOne({ providerId: prov._id, title }, { $set: {
    categoryId, religion, denomination: denoms[0] || '', language: langs, approvalStatus: 'approved', description: desc,
    packages: [
      { type: 'officiant_only', price: p1, durationMins: 90, inclusions: ['Officiant & prayers'], exclusions: ['Materials'] },
      { type: 'with_materials', price: p2, durationMins: 90, inclusions: ['Officiant & prayers', 'All materials in the checklist'], exclusions: [] }],
    materialChecklist: items.map((item) => ({ item, quantity: '1 set', providedInKit: true })) } }, { upsert: true });

  for (const [catName, title, p1, p2, items] of specific || []) {
    const cat = await Category.findOne({ religion, name: catName });
    await mk(title, `${title} conducted by ${name} with ${yrs} years of experience.`, p1, p2, items, cat?._id);
  }
  // Every ceremony category of this faith gets a bookable ceremony from every officiant of that faith
  const base = (specific?.[0]?.[2]) || 1000 + (idx % 5) * 250;
  for (const cat of await Category.find({ religion })) {
    if (await Ceremony.exists({ providerId: prov._id, categoryId: cat._id })) continue;
    await mk(`${cat.name} by ${name}`, `${cat.name} conducted by ${name} with ${yrs} years of experience.`, base, Math.round((base * 1.6) / 100) * 100,
      ['Items as advised by the officiant', 'Flowers', 'Incense or lamp'], cat._id);
  }

  // Open slots for the next 30 days (some days are off so each officiant's availability differs)
  const set = SLOT_SETS[idx % 3], ops = [];
  for (let day = 1; day <= 30; day++) {
    if ((day + idx) % 6 === 0) continue;
    const date = ymd(new Date(Date.now() + day * 864e5));
    for (const [startTime, endTime] of set)
      ops.push({ updateOne: { filter: { providerId: prov._id, date, startTime }, update: { $setOnInsert: { endTime } }, upsert: true } });
  }
  await Slot.bulkWrite(ops, { ordered: false });

  // Demo reviews: 3 per ceremony
  const cers = await Ceremony.find({ providerId: prov._id });
  const docs = [];
  for (const [ci, c] of cers.entries()) {
    if (await Review.exists({ ceremonyId: c._id })) continue;
    for (let k = 0; k < 3; k++) {
      const stars = (ci + k + idx) % 4 === 0 ? 4 : 5, pool = COMMENTS[stars];
      docs.push({ bookingId: new mongoose.Types.ObjectId(), userId: reviewers[(idx + ci + k * 3) % 8]._id, providerId: prov._id, ceremonyId: c._id, rating: stars,
        comment: pool[(ci + k + idx) % pool.length].replaceAll('{o}', name).replaceAll('{c}', c.title.replace(/ by .*/, '')), createdAt: new Date(Date.now() - (ci * 9 + k * 17 + idx * 3) * 864e5) });
    }
  }
  if (docs.length) await Review.insertMany(docs);
  await recomputeRating(prov._id); // rating is always computed from the real review documents, never preset
}
if (!(await User.findOne({ email: 'family@demo.com' }))) await User.create({ name: 'Demo Family', email: 'family@demo.com', role: 'user', phone: '9825111111', passwordHash: hash });
console.log(`Seeded ${DEMO.length} demo officiants with ceremonies, slots and reviews. Demo logins (password ${DEMO_PASSWORD}): family@demo.com, pandit.ramesh@demo.com, imam.abdul@demo.com ...`);
process.exit(0);
