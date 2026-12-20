import test from 'node:test';
import assert from 'node:assert/strict';
import { toList, toPins, isPin, isDate, isTime, cleanPackages, cleanMaterials, cleanSlots, cleanVenue } from '../utils/validators.js';
import { validateEnv } from '../utils/env.js';

test('toList / toPins', () => {
  assert.deepEqual(toList(' Hindi, Gujarati ,,'), ['Hindi', 'Gujarati']);
  assert.deepEqual(toList({ $ne: 1 }), []);
  assert.deepEqual(toPins('395001, 395003'), ['395001', '395003']);
  assert.ok(isPin('395001')); assert.ok(!isPin('3950')); assert.ok(!isPin('39500a'));
});
test('date and time checks', () => {
  assert.ok(isDate('2026-12-25')); assert.ok(!isDate('2026-13-45')); assert.ok(!isDate('tomorrow'));
  assert.ok(isTime('09:30')); assert.ok(!isTime('24:00')); assert.ok(!isTime('9:30'));
});
test('cleanPackages accepts valid and rejects bad data', () => {
  const ok = cleanPackages([{ type: 'officiant_only', price: 2100, durationMins: 90, inclusions: ['Officiant'], isAdmin: true }, { type: 'with_materials', price: '4100', durationMins: 90 }]);
  assert.equal(ok.value.length, 2); assert.equal(ok.value[1].price, 4100); assert.ok(!('isAdmin' in ok.value[0]));
  assert.ok(cleanPackages([]).error);
  assert.ok(cleanPackages([{ type: 'officiant_only', price: -5, durationMins: 90 }]).error);
  assert.ok(cleanPackages([{ type: 'x', price: 500, durationMins: 90 }]).error);
  assert.ok(cleanPackages([{ type: 'officiant_only', price: 500, durationMins: 90 }, { type: 'officiant_only', price: 600, durationMins: 90 }]).error);
});
test('cleanMaterials drops blanks and defaults quantity', () => {
  assert.deepEqual(cleanMaterials([{ item: ' Kalash ', quantity: '' }, { item: '' }]).value, [{ item: 'Kalash', quantity: '1', providedInKit: true }]);
});
test('cleanSlots rejects past dates and reversed times', () => {
  assert.equal(cleanSlots([{ date: '2026-12-25', startTime: '09:00', endTime: '11:00' }], '2026-12-20').value.length, 1);
  assert.ok(cleanSlots([{ date: '2026-12-01', startTime: '09:00', endTime: '11:00' }], '2026-12-20').error);
  assert.ok(cleanSlots([{ date: '2026-12-25', startTime: '11:00', endTime: '09:00' }], '2026-12-20').error);
});
test('cleanVenue needs address, city and 6-digit pin', () => {
  assert.ok(cleanVenue({ line1: '12 Ring Rd', city: 'Surat', pinCode: '395001' }).value);
  assert.ok(cleanVenue({ line1: '12 Ring Rd', city: 'Surat', pinCode: '12' }).error);
  assert.ok(cleanVenue({}).error);
});
test('validateEnv blocks placeholder secrets in production', () => {
  const dev = { MONGO_URI: 'x', JWT_SECRET: 'a', JWT_REFRESH_SECRET: 'b', CLIENT_URL: 'x' };
  assert.deepEqual(validateEnv(dev), []);
  assert.ok(validateEnv({ ...dev, JWT_REFRESH_SECRET: 'a' }).length);
  assert.ok(validateEnv({ ...dev, NODE_ENV: 'production', JWT_SECRET: 'change_me', DEMO_PAYMENTS: 'true' }).length >= 3);
  const strong = { ...dev, NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(40), JWT_REFRESH_SECRET: 'y'.repeat(40), DEMO_PAYMENTS: 'false', RAZORPAY_KEY_ID: 'rzp_live_1', RAZORPAY_KEY_SECRET: 's3cr3t', RAZORPAY_WEBHOOK_SECRET: 'wh' };
  assert.deepEqual(validateEnv(strong), []);
});
