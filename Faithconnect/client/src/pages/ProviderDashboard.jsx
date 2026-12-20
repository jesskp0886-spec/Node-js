import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errMsg } from '../lib/api';

const FAITHS = ['Hinduism', 'Islam', 'Christianity', 'Sikhism', 'Jainism', 'Buddhism', 'Zoroastrianism', 'Online / Virtual Services'];

export default function ProviderDashboard() {
  const qc = useQueryClient(), [otp, setOtp] = useState({}), [msg, setMsg] = useState('');
  const [slot, setSlot] = useState({ date: '', startTime: '', endTime: '' }), [amt, setAmt] = useState('');
  const { data: dash, error } = useQuery({ queryKey: ['pd'], retry: false, queryFn: async () => (await api.get('/providers/dashboard')).data });
  const { data: earn } = useQuery({ queryKey: ['pe'], enabled: !!dash, queryFn: async () => (await api.get('/providers/earnings')).data });
  const { data: bookings = [] } = useQuery({ queryKey: ['pb'], enabled: !!dash, queryFn: async () => (await api.get('/providers/bookings')).data });
  const act = async (fn, ok) => { try { await fn(); setMsg(ok); qc.invalidateQueries(); } catch (e) { setMsg(errMsg(e)); } };

  if (error?.response?.status === 404) return <KycForm onDone={() => qc.invalidateQueries()} />;
  if (dash?.status === 'rejected') return <KycForm note={dash.rejectionReason} onDone={() => qc.invalidateQueries()} />; // rejected officiants can re-apply
  if (!dash) return <p>Loading…</p>;
  const approved = dash.status === 'approved';
  return (
    <>
      <h1 className="mb-1 font-serif text-3xl">Provider dashboard</h1>
      {!approved && <p className="panel mb-4 border-lamp">Your profile is <b>{dash.status}</b>. You can add listings, slots and accept bookings once an admin approves it.{dash.rejectionReason && <> Admin note: {dash.rejectionReason}</>}</p>}
      <div className="mb-6 grid gap-3 sm:grid-cols-5">
        {[['Upcoming', dash.upcoming], ['Completed', dash.completed], ['Withdrawable', `₹${dash.balance}`], ['Awaiting review', `₹${dash.pending}`], ['Commission paid', `₹${dash.commission}`]].map(([k, v]) =>
          <div key={k} className="panel"><p className="text-sm">{k}</p><p className="font-serif text-2xl">{v}</p></div>)}
      </div>
      {msg && <p role="status" className="panel mb-4 text-sm">{msg}</p>}

      <section className="panel mb-6"><h2 className="mb-2 font-serif text-xl">Availability</h2>
        <div className="flex flex-wrap gap-2">
          <input type="date" className="field w-44" onChange={(e) => setSlot({ ...slot, date: e.target.value })} />
          <input type="time" className="field w-32" onChange={(e) => setSlot({ ...slot, startTime: e.target.value })} />
          <input type="time" className="field w-32" onChange={(e) => setSlot({ ...slot, endTime: e.target.value })} />
          <button className="btn" disabled={!approved || !slot.date || !slot.startTime || !slot.endTime} onClick={() => act(() => api.put('/providers/availability', { slots: [slot] }), 'Slot added')}>Add slot</button>
          <button className="btn-ghost" disabled={!approved || !slot.date} onClick={() => act(() => api.put('/providers/availability', { blockDates: [slot.date] }), 'Open slots on that date are blocked')}>Block this date</button>
          <button className="btn-ghost" disabled={!approved || !slot.date} onClick={() => act(() => api.put('/providers/availability', { unblockDates: [slot.date] }), 'Blocked slots on that date are open again')}>Unblock this date</button></div></section>

      <Listings approved={approved} act={act} />

      <h2 className="mb-2 mt-8 font-serif text-xl">Bookings</h2>
      {!bookings.length && <p className="text-sm">No bookings yet.</p>}
      <ul className="space-y-3">{bookings.map((b) => (
        <li key={b._id} className="panel flex flex-wrap items-center justify-between gap-2">
          <span>{b.ceremonyId?.title} · {b.slotId?.date} {b.slotId?.startTime} · {b.venue?.line1}, {b.venue?.city}<br /><small>{b.userId?.name} · {b.userId?.phone} · {b.bookingStatus.replace('_', ' ')}</small></span>
          {b.bookingStatus !== 'pending_payment' && <button className="text-sm underline" onClick={() => { const subject = window.prompt('Describe the problem (short summary)'); if (subject) act(() => api.post('/complaints', { bookingId: b._id, subject }), 'Support ticket sent. Our team will review it.'); }}>Raise a support ticket</button>}
          {b.bookingStatus === 'confirmed' && <span className="flex gap-2"><input className="field w-32" placeholder="Arrival code" maxLength={4} inputMode="numeric" onChange={(e) => setOtp({ ...otp, [b._id]: e.target.value })} />
            <button className="btn" onClick={() => act(() => api.post(`/bookings/${b._id}/verify-otp`, { otp: otp[b._id] }), 'Ceremony marked completed')}>Complete</button></span>}
        </li>))}</ul>

      <h2 className="mb-2 mt-8 font-serif text-xl">Payout</h2>
      <div className="panel flex flex-wrap gap-2"><input type="number" min="1" step="1" className="field w-40" placeholder="Amount (₹)" onChange={(e) => setAmt(e.target.value)} />
        <button className="btn" disabled={!approved} onClick={() => act(() => api.post('/providers/withdrawals', { amount: amt }), 'Payout requested')}>Request payout</button></div>

      <h2 className="mb-2 mt-8 font-serif text-xl">Earnings and payout history</h2>
      <div className="panel text-sm">
        <p className="mb-2 opacity-80">Earnings move to your withdrawable balance when the family reviews the ceremony, or {earn?.reviewWindowDays ?? 7} days after it is completed.</p>
        <ul className="space-y-1">
          {(earn?.payments || []).map((p) => <li key={p._id}>{p.bookingId?.bookingNumber} · ₹{p.amount} (you receive ₹{p.amount - p.commissionAmount}) · {p.status === 'paid' ? (p.payoutStatus === 'released' ? 'released' : p.payoutStatus === 'held' ? 'awaiting review' : 'ceremony pending') : p.status.replace('_', ' ')}</li>)}
          {(earn?.withdrawals || []).map((w) => <li key={w._id}>Payout request ₹{w.amount} · <b>{w.status}</b></li>)}
          {!earn?.payments?.length && !earn?.withdrawals?.length && <li>No earnings yet.</li>}
        </ul>
      </div>
    </>
  );
}

function Listings({ approved, act }) {
  const { data: prof } = useQuery({ queryKey: ['pprof'], queryFn: async () => (await api.get('/providers/profile')).data });
  const { data: cats = [] } = useQuery({ queryKey: ['cats'], queryFn: async () => (await api.get('/categories')).data });
  const { data: mine = [] } = useQuery({ queryKey: ['pl'], queryFn: async () => (await api.get('/providers/ceremonies')).data });
  const [f, setF] = useState({ p1: 2100, d1: 90, p2: 4100, materials: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const mycats = cats.filter((c) => c.religion === prof?.religion);
  const pick = (e) => { const c = cats.find((x) => x._id === e.target.value); setF({ ...f, categoryId: e.target.value, materials: c ? c.defaultMaterialList.map((m) => `${m.item} | ${m.quantity}`).join('\n') : '' }); };
  const submit = (e) => {
    e.preventDefault();
    const pk = (type, price, ex) => ({ type, price: +price, durationMins: +f.d1, inclusions: ['Officiant'], exclusions: ex });
    act(() => api.post('/providers/ceremonies', {
      categoryId: f.categoryId, title: f.title, description: f.description, denomination: f.denomination,
      language: (f.language || '').split(',').map((s) => s.trim()).filter(Boolean),
      packages: [pk('officiant_only', f.p1, ['Materials']), { ...pk('with_materials', f.p2, []), inclusions: ['Officiant', 'Full material kit'] }],
      materialChecklist: f.materials.split('\n').filter(Boolean).map((l) => { const [item, quantity] = l.split('|').map((s) => s.trim()); return { item, quantity: quantity || '1', providedInKit: true }; }),
    }), 'Listing submitted. It goes live after admin approval.');
  };
  return (
    <section className="panel"><h2 className="mb-3 font-serif text-xl">Your ceremony listings</h2>
      <ul className="mb-4 space-y-1 text-sm">{mine.map((c) => <li key={c._id}>{c.title} · <b>{c.approvalStatus}</b></li>)}{!mine.length && <li>No listings yet.</li>}</ul>
      {approved && (
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <select className="field" required onChange={pick}><option value="">Ceremony type ({prof?.religion})</option>{mycats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
          <input className="field" placeholder="Listing title" required onChange={set('title')} />
          <input className="field" placeholder="Denomination / tradition" onChange={set('denomination')} />
          <input className="field" placeholder="Languages (comma separated)" onChange={set('language')} />
          <input className="field" type="number" placeholder="Officiant-only price (₹)" value={f.p1} onChange={set('p1')} />
          <input className="field" type="number" placeholder="With-materials price (₹)" value={f.p2} onChange={set('p2')} />
          <input className="field" type="number" placeholder="Duration (minutes)" value={f.d1} onChange={set('d1')} />
          <textarea className="field sm:col-span-2" rows={2} placeholder="Describe the ceremony" onChange={set('description')} />
          <textarea className="field sm:col-span-2" rows={5} placeholder={'Materials, one per line: item | quantity'} value={f.materials} onChange={set('materials')} />
          <button className="btn sm:col-span-2">Submit listing for approval</button>
        </form>)}
    </section>
  );
}

function KycForm({ onDone, note }) {
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { await api.post('/providers/register', new FormData(e.target)); onDone(); } catch (x) { setErr(errMsg(x)); }
  };
  return (
    <form onSubmit={submit} className="panel mx-auto max-w-lg space-y-3">
      <h1 className="font-serif text-2xl">Tell us about your practice</h1>
      {note !== undefined && <p role="status" className="rounded bg-lamp/20 p-2 text-sm">Your earlier application was not approved{note ? `: ${note}` : '.'} You can correct your details and apply again.</p>}
      <input name="displayName" className="field" placeholder="Name shown to families" required />
      <select name="religion" className="field" required>{FAITHS.map((r) => <option key={r}>{r}</option>)}</select>
      <input name="denominations" className="field" placeholder="Denominations / sects (comma separated)" />
      <input name="languages" className="field" placeholder="Languages (comma separated)" required />
      <input name="servicePinCodes" className="field" placeholder="Service pin codes, 6 digits each (comma separated)" pattern="\s*\d{6}\s*(,\s*\d{6}\s*)*" title="6-digit pin codes separated by commas" required />
      <input name="experienceYears" type="number" min="0" max="80" className="field" placeholder="Years of experience" required />
      <label className="block text-sm">ID proof and institution certificates (PDF, JPG or PNG)<input name="documents" type="file" multiple className="mt-1 block" required /></label>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button className="btn w-full">Submit for verification</button>
    </form>
  );
}
