import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errMsg } from '../lib/api';

function Booking({ b, refresh }) {
  const [otp, setOtp] = useState(''), [rating, setRating] = useState(5), [comment, setComment] = useState(''), [msg, setMsg] = useState('');
  const run = async (fn) => { try { await fn(); refresh(); } catch (e) { setMsg(errMsg(e)); } };
  const ticket = () => { const subject = window.prompt('What went wrong? (short summary)'); if (subject) run(async () => { await api.post('/complaints', { bookingId: b._id, subject }); setMsg('Support ticket sent. Our team will review it.'); }); };
  const done = b.bookingStatus;
  const showOtp = async () => setOtp((await api.get(`/bookings/${b._id}`)).data.handoverOtp);
  return (
    <li className="panel space-y-2">
      <div className="flex justify-between"><b>{b.ceremonyId?.title}</b><span className="text-sm">{b.bookingStatus.replace('_', ' ')}</span></div>
      <p className="text-sm">{b.bookingNumber} · {b.slotId?.date} {b.slotId?.startTime} · ₹{b.totalAmount}</p>
      {b.bookingStatus === 'confirmed' && (<div className="flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={showOtp}>{otp ? `Arrival code: ${otp}` : 'Show arrival code'}</button>
        <button className="btn-ghost" onClick={() => { if (window.confirm('Cancel this booking?')) run(async () => setMsg((await api.patch(`/bookings/${b._id}/cancel`)).data.message)); }}>Cancel booking</button></div>)}
      {b.bookingStatus === 'completed' && (<div className="flex gap-2">
        <select className="field w-24" value={rating} onChange={(e) => setRating(+e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
        <input className="field" placeholder="How was the ceremony?" onChange={(e) => setComment(e.target.value)} />
        <button className="btn" onClick={() => run(() => api.post('/reviews', { bookingId: b._id, rating, comment }))}>Post review</button></div>)}
      {b.bookingStatus !== 'pending_payment' && <button className="text-sm underline" onClick={ticket}>Raise a support ticket</button>}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </li>
  );
}

export default function MyBookings() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ['mine'], queryFn: async () => (await api.get('/bookings/my-bookings')).data });
  return (<><h1 className="mb-4 font-serif text-3xl">My bookings</h1>
    {!data.length ? <p>You have no bookings yet. Find a ceremony on the home page.</p> :
      <ul className="space-y-3">{data.map((b) => <Booking key={b._id} b={b} refresh={() => qc.invalidateQueries({ queryKey: ['mine'] })} />)}</ul>}</>);
}
