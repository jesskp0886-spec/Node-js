import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { api, errMsg } from '../lib/api';
import CeremonyArt from '../components/CeremonyArt';
import { faithByName, hashOf } from '../lib/faiths';

const LABEL = { officiant_only: 'Officiant only', with_materials: 'Officiant + material kit' };
const fmtDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const Stars = ({ n = 0 }) => <span aria-label={`${n} out of 5`} className="text-lamp">{'★'.repeat(Math.round(n))}<span className="text-line">{'★'.repeat(5 - Math.round(n))}</span></span>;

function DemoCheckout({ amount, title, busy, onPay, onClose }) {
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 text-ink shadow-2xl">
        <p className="mb-3 rounded bg-lamp/20 px-2 py-1 text-center text-xs font-semibold uppercase tracking-wider">Demo checkout · no real money</p>
        <h2 className="font-serif text-2xl">FaithConnect</h2>
        <p className="text-sm opacity-80">{title}</p>
        <p className="my-3 text-3xl font-semibold">₹{amount.toLocaleString('en-IN')}</p>
        <label className="mb-2 block text-xs font-medium">Card number<input className="field mt-1" readOnly value="4111 1111 1111 1111" /></label>
        <div className="mb-4 grid grid-cols-2 gap-2">
          <label className="text-xs font-medium">Expiry<input className="field mt-1" readOnly value="12 / 30" /></label>
          <label className="text-xs font-medium">CVV<input className="field mt-1" readOnly value="123" /></label>
        </div>
        <button className="btn-alt w-full" disabled={busy} onClick={onPay}>{busy ? 'Processing…' : `Pay ₹${amount.toLocaleString('en-IN')} (demo)`}</button>
        <button className="btn-ghost mt-2 w-full" disabled={busy} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function CeremonyPage() {
  const { id } = useParams(), nav = useNavigate(), user = useSelector((s) => s.auth.user), [sp] = useSearchParams();
  const [pkg, setPkg] = useState('officiant_only'), [slot, setSlot] = useState(sp.get('slot') || ''), [venue, setVenue] = useState({});
  const [err, setErr] = useState(''), [pay, setPay] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const { data: c } = useQuery({ queryKey: ['c', id], queryFn: async () => (await api.get(`/ceremonies/${id}`)).data });
  const pid = c?.providerId?._id;
  const { data: slots = [] } = useQuery({ queryKey: ['slots', pid], enabled: !!pid, queryFn: async () => (await api.get(`/providers/${pid}/availability`)).data });
  const { data: officiants = [] } = useQuery({ queryKey: ['officiants', id], queryFn: async () => (await api.get(`/ceremonies/${id}/officiants`)).data });
  const { data: reviews = [] } = useQuery({ queryKey: ['reviews', id], queryFn: async () => (await api.get(`/ceremonies/${id}/reviews`)).data });
  if (!c) return <p>Loading…</p>;
  const sel = c.packages.find((p) => p.type === pkg) || c.packages[0];
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const pins = c.providerId.servicePinCodes || [], online = c.religion === 'Online / Virtual Services';
  const pinOk = /^\d{6}$/.test(venue.pinCode || '') && (online || pins.includes(venue.pinCode));
  const venueOk = !!(venue.line1 || '').trim() && !!(venue.city || '').trim() && pinOk;

  const book = async () => {
    setErr('');
    if (!user) return nav('/login');
    try {
      const { data: b } = await api.post('/bookings', { ceremonyId: id, slotId: slot, packageType: sel.type, venue });
      const { data: o } = await api.post('/payments/create-order', { bookingId: b.id });
      if (o.demo) return setPay(o);
      new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency, name: 'FaithConnect', description: c.title,
        handler: async (r) => { await api.post('/payments/verify', r); nav('/bookings'); },
      }).open();
    } catch (x) { setErr(errMsg(x)); }
  };
  const demoPay = async () => {
    setBusy(true);
    try { await api.post('/payments/demo-pay', { orderId: pay.orderId }); nav('/bookings'); }
    catch (x) { setErr(errMsg(x)); setPay(null); } finally { setBusy(false); }
  };

  return (
    <div>
      {pay && <DemoCheckout amount={sel.price} title={c.title} busy={busy} onPay={demoPay} onClose={() => setPay(null)} />}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          <CeremonyArt name={c.categoryId?.name || c.title} faith={faithByName(c.religion)} index={hashOf(c.title)} className="mb-5 h-52 rounded-md" />
          <p className="text-sm text-plum">{c.religion}{c.denomination && `, ${c.denomination}`}</p>
          <h1 className="font-serif text-4xl">{c.title}</h1>
          <p className="mt-2">{c.providerId.displayName} · {c.providerId.experienceYears} years · Speaks {c.providerId.languages?.join(', ')}</p>
          <p className="mt-4 max-w-prose">{c.description}</p>

          <h2 className="mt-8 font-serif text-2xl">Officiants who perform this ceremony</h2>
          <p className="text-sm opacity-70">{officiants.length} available. Pick a time to book with any of them.</p>
          <ul className="mt-3 space-y-3">
            {officiants.map((o) => {
              const here = o.ceremonyId === id;
              return (
                <li key={o.ceremonyId} className={`panel ${here ? 'border-lamp ring-2 ring-lamp/60' : ''}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-xl">{o.provider.displayName} {here && <span className="ml-1 rounded bg-lamp/30 px-2 py-0.5 align-middle text-xs font-sans">Selected</span>}</h3>
                      <p className="text-sm"><Stars n={o.provider.ratingSummary?.avg} /> {o.provider.ratingSummary?.avg?.toFixed(1)} ({o.provider.ratingSummary?.count} reviews) · {o.provider.experienceYears} yrs</p>
                      <p className="text-sm opacity-80">{o.provider.denominations?.join(', ')}{o.provider.denominations?.length ? ' · ' : ''}Speaks {o.provider.languages?.join(', ')}</p>
                    </div>
                    <div className="text-right"><p className="text-xs opacity-70">From</p><p className="text-lg font-semibold">₹{o.minPrice.toLocaleString('en-IN')}</p>
                      {!here && <button className="btn mt-1" onClick={() => nav(`/ceremonies/${o.ceremonyId}`)}>Choose</button>}</div>
                  </div>
                  <p className="mt-3 text-xs font-medium uppercase tracking-wide opacity-70">Next availability</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {o.slots.length ? o.slots.map((s) => (
                      <button key={s._id} onClick={() => (here ? setSlot(s._id) : nav(`/ceremonies/${o.ceremonyId}?slot=${s._id}`))}
                        className={`rounded-md border px-2.5 py-1 text-xs ${here && slot === s._id ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
                        {fmtDate(s.date)} · {s.startTime}
                      </button>)) : <span className="text-sm opacity-70">No open slots right now</span>}
                  </div>
                </li>);
            })}
          </ul>

          <h2 className="mt-8 font-serif text-2xl">Materials you will need</h2>
          <table className="panel mt-3 w-full text-left text-sm"><thead><tr><th>Item</th><th>Quantity</th><th>In kit?</th></tr></thead>
            <tbody>{c.materialChecklist.map((m, i) => <tr key={i} className="border-t border-line"><td className="py-2">{m.item}</td><td>{m.quantity}</td><td>{m.providedInKit ? 'Yes' : 'Included in kit package'}</td></tr>)}</tbody></table>

          <h2 className="mt-8 font-serif text-2xl">Reviews</h2>
          {!reviews.length ? <p className="mt-2 text-sm">No reviews yet.</p> : (<>
            <p className="mt-1 text-sm"><Stars n={avg} /> <b>{avg.toFixed(1)}</b> from {reviews.length} families</p>
            <ul className="mt-3 space-y-2">{reviews.map((r) => (
              <li key={r._id} className="panel text-sm"><Stars n={r.rating} /> <b className="ml-1">{r.userId?.name}</b>
                <span className="opacity-70"> · for {r.providerId?.displayName} · {new Date(r.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span><br />{r.comment}</li>))}</ul></>)}
        </div>

        <aside className="panel h-fit space-y-4 lg:sticky lg:top-4">
          <p className="rounded bg-lamp/20 px-2 py-1 text-center text-xs font-medium">Demo mode: payment is simulated, no real money</p>
          <fieldset><legend className="mb-2 font-medium">Package</legend>
            {c.packages.map((p) => (
              <label key={p.type} className="mb-2 flex cursor-pointer justify-between rounded-md border border-line p-3 has-[:checked]:border-ink has-[:checked]:bg-mist">
                <span><input type="radio" className="mr-2" checked={sel.type === p.type} onChange={() => setPkg(p.type)} />{LABEL[p.type]}<br /><small>{p.durationMins} min</small></span>
                <b>₹{p.price.toLocaleString('en-IN')}</b>
              </label>))}
          </fieldset>
          <label className="block text-sm font-medium">Date and time with {c.providerId.displayName}
            <select className="field mt-1" value={slot} onChange={(e) => setSlot(e.target.value)}>
              <option value="">{slots.length ? 'Choose a slot' : 'No open slots right now'}</option>
              {slots.map((s) => <option key={s._id} value={s._id}>{fmtDate(s.date)}, {s.startTime}–{s.endTime}</option>)}</select></label>
          <input className="field" placeholder="Venue address" required maxLength={200} onChange={(e) => setVenue({ ...venue, line1: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className="field" placeholder="City" required maxLength={60} onChange={(e) => setVenue({ ...venue, city: e.target.value })} />
            <input className="field" placeholder="Pin code" required inputMode="numeric" maxLength={6} onChange={(e) => setVenue({ ...venue, pinCode: e.target.value.trim() })} /></div>
          {!online && pins.length > 0 && <p className="text-xs opacity-70">{c.providerId.displayName} serves pin codes: {pins.join(', ')}</p>}
          {!online && venue.pinCode?.length === 6 && !pins.includes(venue.pinCode) && <p role="alert" className="text-xs text-red-700">This officiant does not serve pin code {venue.pinCode}. Choose another officiant above.</p>}
          {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
          {!user && <p className="text-xs">You will be asked to <Link className="underline" to="/login">log in</Link> first. Demo family login: family@demo.com / Demo@1234</p>}
          <button className="btn-alt w-full" disabled={!slot || !venueOk} onClick={book}>Pay ₹{sel.price.toLocaleString('en-IN')} and confirm</button>
        </aside>
      </div>
    </div>
  );
}

// key={id} resets the form when the person switches to another officiant
export default function Ceremony() { const { id } = useParams(); return <CeremonyPage key={id} />; }
