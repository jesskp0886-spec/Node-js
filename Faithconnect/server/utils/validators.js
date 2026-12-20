// Pure parsing/validation helpers shared by the routes (unit-tested, no DB imports).
export const PACKAGE_TYPES = ['officiant_only', 'with_materials'];
export const toList = (v, max = 20, len = 60) =>
  (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [])
    .map((s) => String(s).trim().slice(0, len)).filter(Boolean).slice(0, max);
export const isPin = (p) => /^\d{6}$/.test(String(p));
export const toPins = (v) => toList(v, 30, 6);
export const today = () => new Date().toISOString().slice(0, 10);
const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isDate = (d) => DATE.test(String(d)) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
export const isTime = (t) => TIME.test(String(t));

// Returns { value } or { error }
export function cleanPackages(input) {
  if (!Array.isArray(input) || !input.length || input.length > 2) return { error: 'Add one or two packages' };
  const seen = new Set(), out = [];
  for (const p of input) {
    if (!PACKAGE_TYPES.includes(p?.type) || seen.has(p.type)) return { error: 'Package types must be officiant_only and/or with_materials, once each' };
    seen.add(p.type);
    const price = Number(p.price), dur = Number(p.durationMins);
    if (!Number.isInteger(price) || price < 100 || price > 1000000) return { error: 'Package price must be a whole number between 100 and 1,000,000' };
    if (!Number.isInteger(dur) || dur < 15 || dur > 1440) return { error: 'Duration must be between 15 and 1440 minutes' };
    out.push({ type: p.type, price, durationMins: dur, inclusions: toList(p.inclusions, 15, 80), exclusions: toList(p.exclusions, 15, 80) });
  }
  return { value: out };
}
export function cleanMaterials(input) {
  if (!Array.isArray(input) || input.length > 60) return { error: 'Material list is too long' };
  return { value: input.map((m) => ({ item: String(m?.item ?? '').trim().slice(0, 80), quantity: String(m?.quantity ?? '1').trim().slice(0, 30) || '1', providedInKit: m?.providedInKit !== false })).filter((m) => m.item) };
}
export function cleanSlots(input, now = today()) {
  if (!Array.isArray(input) || input.length > 100) return { error: 'Send at most 100 slots at a time' };
  const out = [];
  for (const s of input) {
    if (!isDate(s?.date) || !isTime(s?.startTime) || !isTime(s?.endTime)) return { error: 'Each slot needs a valid date (YYYY-MM-DD), start time and end time (HH:MM)' };
    if (s.date < now) return { error: 'Slots cannot be in the past' };
    if (s.endTime <= s.startTime) return { error: 'Slot end time must be after the start time' };
    out.push({ date: s.date, startTime: s.startTime, endTime: s.endTime });
  }
  return { value: out };
}
export function cleanVenue(v) {
  const line1 = String(v?.line1 ?? '').trim().slice(0, 200), city = String(v?.city ?? '').trim().slice(0, 60), pinCode = String(v?.pinCode ?? '').trim();
  if (!line1 || !city) return { error: 'Enter the venue address and city' };
  if (!isPin(pinCode)) return { error: 'Enter a valid 6-digit pin code' };
  return { value: { line1, city, pinCode } };
}
