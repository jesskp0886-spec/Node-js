// Pure helpers (no database imports) so they can be unit-tested without MongoDB.
import crypto from 'crypto';

export const ONLINE_FAITH = 'Online / Virtual Services';

// ---------- input safety ----------
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const isObjectId = (s) => typeof s === 'string' && /^[0-9a-f]{24}$/i.test(s);
export const str = (v, max = 100) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);

// Removes Mongo operator keys ("$gt", "a.b") from untrusted objects, in place.
export function stripOperators(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8) return obj;
  for (const k of Object.keys(obj)) {
    if (k.startsWith('$') || k.includes('.')) delete obj[k];
    else stripOperators(obj[k], depth + 1);
  }
  return obj;
}
export const sanitize = (req, res, next) => {
  stripOperators(req.body); stripOperators(req.query); stripOperators(req.params);
  next();
};

// Constant-time string comparison
export const safeEqualStr = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// ---------- rate limiting (in-memory; use Redis if you run several server instances) ----------
export class RateLimiter {
  constructor({ windowMs, max }) { this.windowMs = windowMs; this.max = max; this.hits = new Map(); }
  check(key, now = Date.now()) {
    let e = this.hits.get(key);
    if (!e || e.reset <= now) { e = { count: 0, reset: now + this.windowMs }; this.hits.set(key, e); }
    e.count++;
    return e.count > this.max ? { allowed: false, retryAfterMs: e.reset - now } : { allowed: true, remaining: this.max - e.count };
  }
  sweep(now = Date.now()) { for (const [k, e] of this.hits) if (e.reset <= now) this.hits.delete(k); }
}
export function rateLimit({ windowMs, max, message = 'Too many requests. Please try again later.', key = (req) => req.ip }) {
  const lim = new RateLimiter({ windowMs, max });
  setInterval(() => lim.sweep(), Math.max(windowMs, 60000)).unref();
  return (req, res, next) => {
    const r = lim.check(String(key(req)));
    if (r.allowed) return next();
    res.set('Retry-After', String(Math.ceil(r.retryAfterMs / 1000)));
    res.status(429).json({ message });
  };
}

// ---------- OTP lockout ----------
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LOCK_MS = 15 * 60 * 1000;
export const otpLockRemaining = (lockedUntil, now = Date.now()) => {
  const t = lockedUntil ? new Date(lockedUntil).getTime() : 0;
  return t > now ? t - now : 0;
};

// ---------- service area ----------
// Online providers serve everyone; offline providers only the pin codes they listed.
export const venueServed = (provider, venue) => {
  if (!provider) return false;
  if (provider.religion === ONLINE_FAITH) return true;
  const pin = String(venue?.pinCode ?? '').trim();
  return /^\d{6}$/.test(pin) && (provider.servicePinCodes || []).map(String).includes(pin);
};

// ---------- payouts ----------
export const isReleasable = (completedAt, days, now = Date.now()) =>
  !!completedAt && new Date(completedAt).getTime() <= now - days * 864e5;
