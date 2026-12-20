import dns from 'node:dns';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import discovery from './routes/discovery.js';
import provider from './routes/provider.js';
import booking from './routes/booking.js';
import payment from './routes/payment.js';
import admin from './routes/admin.js';
import complaints from './routes/complaints.js';
import { sanitize, rateLimit } from './utils/security.js';
import { validateEnv } from './utils/env.js';
import { startSweeper } from './utils/sweeper.js';

// Optional: only if your network's DNS cannot resolve MongoDB Atlas (SRV) hostnames, e.g. DNS_SERVERS=8.8.8.8,1.1.1.1
if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));

const envErrors = validateEnv(process.env);
if (envErrors.length) { console.error('Configuration problems:\n - ' + envErrors.join('\n - ')); process.exit(1); }

const app = express();
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : process.env.TRUST_PROXY); // needed for per-IP rate limits behind a proxy/load balancer
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(cookieParser());
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '100kb' })); // raw body for signature check
app.use(express.json({ limit: '100kb' }));
app.use(sanitize); // strips Mongo operators ($gt, a.b) from body, query and params
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 300, message: 'Too many requests. Slow down a little.' }));

app.get('/api/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
app.use('/api/auth', auth);
app.use('/api', discovery);
app.use('/api/providers', provider);
app.use('/api/bookings', booking);
app.use('/api/payments', payment);
app.use('/api/reviews', booking.reviews);
app.use('/api/complaints', complaints);
app.use('/api/admin', admin);

app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use((err, req, res, next) => {
  const status = err.name === 'MulterError' ? 400 : err.type === 'entity.too.large' ? 413 : err.status || 500;
  if (status >= 500) console.error(err);
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'Server error' : err.message || 'Server error';
  res.status(status).json({ message });
});

await mongoose.connect(process.env.MONGO_URI);
startSweeper();
const server = app.listen(process.env.PORT || 5001, () => console.log(`FaithConnect API ready on port ${process.env.PORT || 5001}`));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => mongoose.connection.close().then(() => process.exit(0))));
