import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeRegex, isObjectId, str, stripOperators, safeEqualStr, RateLimiter, otpLockRemaining, OTP_LOCK_MS, venueServed, isReleasable } from '../utils/security.js';

test('escapeRegex neutralises regex metacharacters', () => {
  const re = new RegExp(escapeRegex('a.*(b)+'), 'i');
  assert.ok(re.test('xa.*(b)+y'));
  assert.ok(!re.test('aaaab'));
  assert.equal(new RegExp(escapeRegex('(a+)+$')).test('aaaaaaaaaaaaaaaaaaaaaaaa!'), false);
});
test('isObjectId / str', () => {
  assert.ok(isObjectId('507f1f77bcf86cd799439011'));
  assert.ok(!isObjectId('profile')); assert.ok(!isObjectId({ $ne: 1 }));
  assert.equal(str({ $ne: 1 }), undefined); assert.equal(str('  hi  '), 'hi'); assert.equal(str('abcdef', 3), 'abc');
});
test('stripOperators removes $ and dotted keys at any depth', () => {
  const o = { email: { $gt: '' }, a: { b: { $where: 'x', ok: 1 } }, 'x.y': 1, fine: 'yes' };
  stripOperators(o);
  assert.deepEqual(o, { email: {}, a: { b: { ok: 1 } }, fine: 'yes' });
});
test('safeEqualStr', () => {
  assert.ok(safeEqualStr('1234', '1234')); assert.ok(!safeEqualStr('1234', '1235')); assert.ok(!safeEqualStr('1234', '12345'));
});
test('RateLimiter blocks after max and resets after the window', () => {
  const l = new RateLimiter({ windowMs: 1000, max: 3 });
  for (let i = 0; i < 3; i++) assert.ok(l.check('ip', 0).allowed);
  const r = l.check('ip', 10); assert.equal(r.allowed, false); assert.ok(r.retryAfterMs > 0);
  assert.ok(l.check('other', 10).allowed);
  assert.ok(l.check('ip', 1001).allowed);
});
test('otpLockRemaining', () => {
  const now = 1_000_000;
  assert.equal(otpLockRemaining(null, now), 0);
  assert.equal(otpLockRemaining(new Date(now - 1), now), 0);
  assert.equal(otpLockRemaining(new Date(now + OTP_LOCK_MS), now), OTP_LOCK_MS);
});
test('venueServed enforces the provider service pin codes', () => {
  const p = { religion: 'Hinduism', servicePinCodes: ['395001', '395007'] };
  assert.ok(venueServed(p, { pinCode: '395001' }));
  assert.ok(!venueServed(p, { pinCode: '110001' }));
  assert.ok(!venueServed(p, { pinCode: '39500' })); assert.ok(!venueServed(p, {})); assert.ok(!venueServed(null, { pinCode: '395001' }));
  assert.ok(venueServed({ religion: 'Online / Virtual Services', servicePinCodes: [] }, {}));
});
test('isReleasable honours the review window', () => {
  const now = Date.parse('2026-12-20T00:00:00Z');
  assert.ok(!isReleasable(null, 7, now));
  assert.ok(!isReleasable('2026-12-15T00:00:00Z', 7, now));
  assert.ok(isReleasable('2026-12-13T00:00:00Z', 7, now));
});
