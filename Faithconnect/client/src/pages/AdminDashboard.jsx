import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errMsg } from '../lib/api';

const TABS = ['Overview', 'Officiants', 'Listings', 'Categories', 'Bookings', 'Complaints', 'Reviews', 'Users', 'Payouts'];
const useGet = (key, url, params) => useQuery({ queryKey: [key, params], queryFn: async () => (await api.get(url, { params })).data });

export default function AdminDashboard() {
  const [tab, setTab] = useState('Overview'), qc = useQueryClient(), [msg, setMsg] = useState('');
  const refresh = () => qc.invalidateQueries();
  const run = (fn) => fn().then(refresh).catch((e) => setMsg(errMsg(e)));
  const openDoc = async (url) => {
    const { data } = await api.get(`/admin/documents/${url.split('/').pop()}`, { responseType: 'blob' });
    window.open(URL.createObjectURL(data));
  };
  const { data: k } = useGet('ak', '/admin/dashboard');
  const { data: provs = [] } = useGet('ap', '/admin/providers');
  const { data: cer = [] } = useGet('ac', '/admin/ceremonies');
  const { data: bk = [] } = useGet('ab', '/admin/bookings');
  const { data: pay = [] } = useGet('apay', '/admin/payments');
  const { data: cmp = [] } = useGet('acm', '/admin/complaints');
  const { data: wd = [] } = useGet('aw', '/admin/withdrawals');
  const { data: rv = [] } = useGet('arv', '/admin/reviews');
  const { data: us = [] } = useGet('au', '/admin/users');
  const [cat, setCat] = useState({ religion: 'Hinduism', materials: '' });

  const Row = ({ children }) => <li className="panel flex flex-wrap items-center justify-between gap-2 text-sm">{children}</li>;
  return (
    <>
      <h1 className="mb-4 font-serif text-3xl">Admin</h1>
      <div className="mb-6 flex flex-wrap gap-2">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={t === tab ? 'btn' : 'btn-ghost'}>{t}</button>)}</div>
      {msg && <p role="alert" className="mb-3 text-sm text-red-700">{msg}</p>}

      {tab === 'Overview' && k && <>
        <div className="grid gap-3 sm:grid-cols-4">{[['Families', k.users], ['Verified officiants', k.providers], ['Awaiting verification', k.pendingProviders], ['Bookings', k.bookings], ['Booking value', `₹${k.gmv}`], ['Commission earned', `₹${k.commission}`], ['Refunds to process', k.pendingRefunds]].map(([a, b]) =>
          <div key={a} className="panel"><p className="text-sm">{a}</p><p className="font-serif text-2xl">{b}</p></div>)}</div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="panel text-sm"><h2 className="mb-2 font-serif text-xl">Top ceremonies</h2><ul className="space-y-1">{k.topCeremonies.map((t) => <li key={t.id}>{t.title} · {t.n} booking{t.n === 1 ? '' : 's'}</li>)}{!k.topCeremonies.length && <li>No bookings yet.</li>}</ul></div>
          <div className="panel text-sm"><h2 className="mb-2 font-serif text-xl">Demand by city</h2><ul className="space-y-1">{k.cityDemand.map((c) => <li key={c.city} className="capitalize">{c.city} · {c.n} booking{c.n === 1 ? '' : 's'}</li>)}{!k.cityDemand.length && <li>No bookings yet.</li>}</ul></div>
        </div></>}

      {tab === 'Officiants' && <ul className="space-y-2">{provs.map((p) => (
        <Row key={p._id}><span><b>{p.displayName}</b> · {p.religion} · {p.experienceYears} yrs · {p.userId?.email} · <b>{p.verificationStatus}</b><br />
          {p.documents.map((d, i) => <button key={i} className="mr-3 underline" onClick={() => openDoc(d.url)}>View document {i + 1}</button>)}</span>
          <span className="flex gap-2">
            {p.verificationStatus !== 'approved' && <button className="btn" onClick={() => run(() => api.patch(`/admin/providers/${p._id}/verify`, { status: 'approved' }))}>Approve</button>}
            {p.verificationStatus === 'pending' && <button className="btn-ghost" onClick={() => { const reason = window.prompt('Reason for rejection (the officiant will see it)'); if (reason !== null) run(() => api.patch(`/admin/providers/${p._id}/verify`, { status: 'rejected', reason })); }}>Reject</button>}
            {p.verificationStatus === 'approved' && <button className="btn-ghost" onClick={() => run(() => api.patch(`/admin/providers/${p._id}/verify`, { status: 'suspended' }))}>Suspend</button>}</span></Row>))}</ul>}

      {tab === 'Listings' && <ul className="space-y-2">{cer.map((c) => (
        <Row key={c._id}><span>{c.title} · {c.providerId?.displayName} · <b>{c.approvalStatus}</b></span>
          <span className="flex gap-2"><button className="btn" onClick={() => run(() => api.patch(`/admin/ceremonies/${c._id}/approve`, { approve: true }))}>Publish</button>
            <button className="btn-ghost" onClick={() => run(() => api.patch(`/admin/ceremonies/${c._id}/approve`, { approve: false }))}>Unpublish</button></span></Row>))}</ul>}

      {tab === 'Categories' && (
        <form className="panel grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(() => api.post('/admin/categories', { religion: cat.religion, name: cat.name, description: cat.description,
          defaultMaterialList: cat.materials.split('\n').filter(Boolean).map((l) => { const [item, quantity] = l.split('|').map((s) => s.trim()); return { item, quantity: quantity || '1' }; }) })).then(() => setMsg('Category saved')); }}>
          <select className="field" onChange={(e) => setCat({ ...cat, religion: e.target.value })}>{['Hinduism', 'Islam', 'Christianity', 'Sikhism', 'Jainism', 'Buddhism', 'Zoroastrianism', 'Online / Virtual Services'].map((r) => <option key={r}>{r}</option>)}</select>
          <input className="field" required placeholder="Ceremony name" onChange={(e) => setCat({ ...cat, name: e.target.value })} />
          <input className="field sm:col-span-2" placeholder="Description" onChange={(e) => setCat({ ...cat, description: e.target.value })} />
          <textarea className="field sm:col-span-2" rows={5} placeholder="Default materials, one per line: item | quantity" onChange={(e) => setCat({ ...cat, materials: e.target.value })} />
          <button className="btn sm:col-span-2">Add ceremony category</button></form>)}

      {tab === 'Bookings' && <><ul className="mb-6 space-y-2">{bk.map((b) => <Row key={b._id}><span>{b.bookingNumber} · {b.userId?.name} → {b.providerId?.displayName} · ₹{b.totalAmount} · {b.bookingStatus.replace('_', ' ')} / {b.paymentStatus}</span></Row>)}</ul>
        <h2 className="mb-2 font-serif text-xl">Payments</h2><ul className="space-y-2">{pay.map((p) => <Row key={p._id}><span>{p.bookingId?.bookingNumber} · ₹{p.amount} · commission ₹{p.commissionAmount} · <b>{p.status.replace('_', ' ')}</b></span>
          {['paid', 'refund_requested'].includes(p.status) && <button className="btn-ghost" onClick={() => { if (window.confirm(`Refund ₹${p.amount}? Real Razorpay payments are refunded through the gateway.`)) run(() => api.patch(`/admin/payments/${p._id}/refund`)); }}>Refund</button>}</Row>)}</ul></>}

      {tab === 'Complaints' && <ul className="space-y-2">{!cmp.length && <li>No complaints.</li>}{cmp.map((c) => <Row key={c._id}><span><b>{c.subject}</b> · {c.raisedBy?.name} ({c.raisedBy?.role}) · {c.bookingId?.bookingNumber} · {c.status}</span>
        <button className="btn" onClick={() => { const resolution = window.prompt('Resolution note'); if (resolution) run(() => api.patch(`/admin/complaints/${c._id}`, { status: 'resolved', resolution })); }}>Resolve</button></Row>)}</ul>}

      {tab === 'Reviews' && <ul className="space-y-2">{!rv.length && <li>No reviews yet.</li>}{rv.map((x) => <Row key={x._id}><span>{'★'.repeat(x.rating)} · {x.userId?.name} → {x.providerId?.displayName}<br /><small>{x.comment} {x.isHidden && <b>(hidden)</b>}</small></span>
        <button className="btn-ghost" onClick={() => run(() => api.patch(`/admin/reviews/${x._id}/hide`, { hidden: !x.isHidden }))}>{x.isHidden ? 'Show' : 'Hide'}</button></Row>)}</ul>}

      {tab === 'Users' && <ul className="space-y-2">{us.map((u) => <Row key={u._id}><span><b>{u.name}</b> · {u.email} · {u.role} · {u.isActive ? 'active' : <b>deactivated</b>}</span>
        {u.role !== 'admin' && <button className="btn-ghost" onClick={() => run(() => api.patch(`/admin/users/${u._id}/status`, { isActive: !u.isActive }))}>{u.isActive ? 'Deactivate' : 'Reactivate'}</button>}</Row>)}</ul>}

      {tab === 'Payouts' && <ul className="space-y-2">{!wd.length && <li>No payout requests.</li>}{wd.map((w) => <Row key={w._id}><span>{w.providerId?.displayName} · ₹{w.amount} · {w.status}</span>
        {w.status === 'requested' && <span className="flex gap-2"><button className="btn" onClick={() => run(() => api.patch(`/admin/withdrawals/${w._id}`, { status: 'paid' }))}>Mark paid</button>
          <button className="btn-ghost" onClick={() => run(() => api.patch(`/admin/withdrawals/${w._id}`, { status: 'rejected' }))}>Reject</button></span>}</Row>)}</ul>}
    </>
  );
}
