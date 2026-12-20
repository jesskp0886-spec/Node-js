import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errMsg } from '../lib/api';
import { FAITHS, themeVars } from '../lib/faiths';
import FaithLogo from '../components/FaithLogo';
import Motif, { Motes } from '../components/Motif';
import useReveal from '../lib/useReveal';

const FALLBACK_REVIEWS = [
  { _id: 'a', rating: 5, comment: 'Booking a priest for our Griha Pravesh took five minutes. He arrived on time and explained every ritual.', userId: { name: 'Priya Desai' }, ceremonyId: { title: 'Griha Pravesh' } },
  { _id: 'b', rating: 5, comment: 'The materials list was exactly right, so nothing was missing on the day of our Nikah.', userId: { name: 'Rohan Patel' }, ceremonyId: { title: 'Nikah' } },
  { _id: 'c', rating: 5, comment: 'A calm, respectful pastor for our baby\u2019s baptism. Our families were very happy.', userId: { name: 'Neha Shah' }, ceremonyId: { title: 'Baptism' } },
];
const VALUES = [
  ['Verified officiants', 'Identity and institutional certificates are checked before anyone can take bookings.'],
  ['Clear packages', 'See price, duration and the exact materials needed, with or without a material kit.'],
  ['Confirmed time slots', 'Pick from real availability. No phone calls, no back and forth.'],
  ['Safe payment and arrival code', 'Pay online. A 4-digit code confirms the ceremony happened before the officiant is paid.'],
];
const STEPS = [
  ['Choose your tradition', 'Pick a faith and the ceremony you need.'],
  ['Compare officiants', 'See ratings, languages, experience and open dates.'],
  ['Book and pay', 'Select a package and time, then pay securely.'],
  ['Hold the ceremony', 'Share your arrival code, then leave a review.'],
];
const POSTS = [
  ['What to prepare for a Griha Pravesh', 'Hinduism · 4 min read', 'A house-warming puja goes smoothly when the basics are ready the night before.',
    'Clean the home and keep the main door free. Your priest will usually ask for a kalash, coconut, mango leaves, flowers, ghee, and havan samagri. Choose the "with materials" package if you would rather not shop for these. Fix the muhurat with your priest at least a week ahead, and keep one family member free to assist during the havan.'],
  ['A simple guide to a Nikah ceremony', 'Islam · 5 min read', 'Understand the key parts of the Nikah so the day feels calm instead of rushed.',
    'The Nikah needs the consent of both partners, two witnesses, and an agreed mehr. The imam recites the khutbah, and the couple then signs the marriage register. Arrange the documents early, confirm the witnesses, and agree the time with your imam so guests are seated before it begins.'],
  ['Choosing an officiant you can trust', 'General · 3 min read', 'Ratings are helpful, but a few other details matter as much.',
    'Look for verified profiles, a language you are comfortable with, and a denomination that matches your family\u2019s customs. Read recent reviews for the same ceremony, and check that the package states its duration and what is included. If something is unclear, ask before you book.'],
  ['Virtual ceremonies for families far apart', 'Online · 3 min read', 'Live video prayers let relatives join from anywhere.',
    'A stable internet connection, a quiet room, and a small lamp or flowers are enough for most online blessings. Share the joining details with relatives a day early and test the audio together. Your officiant can guide remote guests through each step.'],
  ['Understanding Baptism and Christening', 'Christianity · 4 min read', 'What families usually need on the day.',
    'Most churches and pastors ask for a baptismal gown, a candle, and the names of the godparents. Some also need a baptism preparation talk first. Agree the date, venue and any certificate you need with your pastor in advance.'],
  ['Why a verified arrival code matters', 'FaithConnect · 2 min read', 'A small step that protects both families and officiants.',
    'After you pay, you receive a 4-digit code. The officiant enters it on arrival, which marks the ceremony as done and releases their earnings. It keeps payments safe for families and makes payouts fair for officiants.'],
];

const H = ({ children, sub }) => (<div className="mb-6"><h2 className="font-serif text-3xl sm:text-4xl">{children}</h2><span className="ornament ornament-dark" aria-hidden="true" />{sub && <p className="max-w-2xl opacity-80">{sub}</p>}</div>);

export default function Landing() {
  const { hash } = useLocation();
  const [i, setI] = useState(0), [open, setOpen] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' }), [msg, setMsg] = useState(null);
  const { data } = useQuery({ queryKey: ['featured'], queryFn: async () => (await api.get('/featured')).data });
  useReveal([data]);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % FAITHS.length), 3500); return () => clearInterval(t); }, []);
  useEffect(() => { if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80); else window.scrollTo(0, 0); }, [hash]);
  const f = FAITHS[i], reviews = data?.reviews?.length ? data.reviews : FALLBACK_REVIEWS, s = data?.stats;
  const send = async (e) => {
    e.preventDefault(); setMsg(null);
    try { const { data: d } = await api.post('/contact', form); setMsg({ ok: true, t: d.message }); setForm({ name: '', email: '', phone: '', subject: '', message: '' }); }
    catch (x) { setMsg({ ok: false, t: errMsg(x) }); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-20">
      {/* Home / hero */}
      <section id="home" className="hero relative -mt-2 flex items-center overflow-hidden rounded-md" style={{ '--p': f.theme.p, '--d': f.theme.d, minHeight: 'min(560px, 80vh)', background: `radial-gradient(circle at 80% 45%, ${f.theme.l}, transparent 60%), linear-gradient(135deg, ${f.theme.s}, ${f.theme.l})`, transition: 'background .8s' }}>
        <div className="halo" aria-hidden="true" />
        <Motif k={f.motif} className="hero-motif" />
        <FaithLogo key={f.slug} slug={f.slug} className="hero-logo" main={f.theme.d} accent={f.theme.p} />
        <Motes />
        <div className="relative max-w-xl p-8 sm:p-12" style={{ color: f.theme.d }}>
          <p className="rise greet font-serif text-lg italic" style={{ '--i': 0 }}>{f.greeting}</p>
          <span className="ornament rise" style={{ '--i': 1 }} aria-hidden="true" />
          <h1 className="rise font-serif text-4xl leading-tight sm:text-5xl" style={{ '--i': 2 }}>Book a trusted priest, imam, pastor or granthi for every sacred moment.</h1>
          <p className="rise mt-4 opacity-85" style={{ '--i': 3 }}>FaithConnect brings verified officiants from eight traditions together. Compare packages, check real availability and book your ceremony online.</p>
          <div className="rise mt-6 flex flex-wrap gap-3" style={{ '--i': 4 }}>
            <Link to="/browse" className="glow-btn rounded-md px-5 py-2.5 text-sm font-semibold text-white" style={{ background: f.theme.p }}>Find an officiant</Link>
            <a href="#how" className="rounded-md border px-5 py-2.5 text-sm font-semibold hover:bg-white/50" style={{ borderColor: f.theme.d }}>How it works</a>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section data-reveal className="reveal grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
        {[[s?.officiants ?? 24, 'Verified officiants'], [s?.ceremonies ?? 150, 'Ceremonies to book'], [s?.faiths ?? 8, 'Traditions'], [s?.reviews ?? 400, 'Family reviews']].map(([n, l]) => (
          <div key={l} className="panel"><p className="text-3xl font-semibold text-[var(--p)]">{n}+</p><p className="text-sm">{l}</p></div>))}
      </section>

      {/* About */}
      <section id="about" data-reveal className="reveal scroll-mt-24">
        <H sub="FaithConnect is a marketplace that connects families with verified religious officiants. We make it simple to find the right person for your tradition, language and city, and to book with confidence.">About FaithConnect</H>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(([t, d]) => (<div key={t} className="panel card-lift"><h3 className="font-serif text-xl">{t}</h3><p className="mt-2 text-sm opacity-80">{d}</p></div>))}
        </div>
      </section>

      {/* Services */}
      <section id="services" data-reveal className="reveal scroll-mt-24">
        <H sub="Weddings, house blessings, naming ceremonies, prayers and memorials. Choose a tradition to see its ceremonies.">Our services</H>
        <ul className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FAITHS.map((t) => (
            <li key={t.slug}><Link to={`/faith/${t.slug}`} style={{ ...themeVars(t.theme), background: `linear-gradient(135deg, ${t.theme.l}, ${t.theme.p})` }}
              className="tile relative flex h-28 items-end overflow-hidden rounded-md p-3 text-white">
              <FaithLogo slug={t.slug} className="tile-logo" />
              <span className="absolute inset-0" style={{ background: `linear-gradient(to top, ${t.theme.d}99, transparent 70%)` }} />
              <span className="relative font-serif text-lg leading-tight">{t.name}</span></Link></li>))}
        </ul>
        <div className="mt-8 rounded-md border border-line p-6 sm:p-8" id="how" style={{ background: 'linear-gradient(135deg, #FFF7E4, #FFE3A0)' }}>
          <h3 className="font-serif text-2xl">How it works</h3>
          <ol className="stagger mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([t, d], n) => (<li key={t} className="flex gap-3"><span className="pulse-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--p)] font-semibold text-white">{n + 1}</span><span><b>{t}</b><br /><span className="text-sm opacity-80">{d}</span></span></li>))}
          </ol>
          <Link to="/browse" className="btn mt-6">Browse all ceremonies</Link>
        </div>
      </section>

      {/* Featured officiants */}
      {!!data?.officiants?.length && (
        <section data-reveal className="reveal">
          <H sub="Our highest rated officiants right now.">Top rated officiants</H>
          <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.officiants.slice(0, 4).map((o) => (
              <li key={o._id} className="panel card-lift"><p className="text-sm text-plum">{o.religion}</p><h3 className="font-serif text-lg">{o.displayName}</h3>
                <p className="mt-1 text-sm"><span className="text-lamp">★</span> {o.ratingSummary?.avg?.toFixed(1)} ({o.ratingSummary?.count}) · {o.experienceYears} yrs</p>
                <p className="text-xs opacity-70">{o.languages?.join(', ')}</p></li>))}
          </ul>
        </section>)}

      {/* Reviews */}
      <section id="reviews" data-reveal className="reveal scroll-mt-24">
        <H sub="What families say after their ceremony.">Reviews</H>
        <ul className="stagger grid gap-4 md:grid-cols-3">
          {reviews.slice(0, 6).map((r) => (
            <li key={r._id} className="panel card-lift"><p className="text-lamp">{'★'.repeat(r.rating)}</p>
              <p className="mt-2 text-sm">“{r.comment}”</p>
              <p className="mt-3 text-sm font-medium">{r.userId?.name}</p><p className="text-xs opacity-70">{r.ceremonyId?.title}{r.providerId?.displayName ? ` · with ${r.providerId.displayName}` : ''}</p></li>))}
        </ul>
      </section>

      {/* Blog */}
      <section id="blog" data-reveal className="reveal scroll-mt-24">
        <H sub="Guides and tips to help you plan.">Blog</H>
        <ul className="stagger grid gap-4 md:grid-cols-3">
          {POSTS.map(([t, meta, intro, body], n) => (
            <li key={t} className="panel card-lift flex flex-col"><p className="text-xs text-plum">{meta}</p><h3 className="mt-1 font-serif text-xl">{t}</h3>
              <p className="mt-2 text-sm opacity-80">{intro}</p>
              {open === n && <p className="mt-2 text-sm">{body}</p>}
              <button className="mt-auto self-start pt-3 text-sm font-medium underline" onClick={() => setOpen(open === n ? null : n)}>{open === n ? 'Show less' : 'Read more'}</button></li>))}
        </ul>
      </section>

      {/* Contact */}
      <section id="contact" data-reveal className="reveal scroll-mt-24">
        <H sub="Questions, feedback or want to join as an officiant? Send us a message.">Contact us</H>
        <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
          <div className="panel space-y-3 text-sm">
            <p><b>Email</b><br />hello@faithconnect.demo</p>
            <p><b>Phone</b><br />+91 98765 43210</p>
            <p><b>Office</b><br />FaithConnect Demo Office, India</p>
            <p><b>Hours</b><br />Mon to Sat, 9 am to 6 pm</p>
            <p className="pt-2"><Link to="/register" className="underline">Join as an officiant</Link></p>
          </div>
          <form onSubmit={send} className="panel space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="field" placeholder="Your name *" value={form.name} onChange={set('name')} required />
              <input className="field" type="email" placeholder="Email *" value={form.email} onChange={set('email')} required /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="field" placeholder="Phone" value={form.phone} onChange={set('phone')} />
              <input className="field" placeholder="Subject" value={form.subject} onChange={set('subject')} /></div>
            <textarea className="field" rows="4" placeholder="Your message *" value={form.message} onChange={set('message')} required />
            {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-green-800' : 'text-red-700'}`}>{msg.t}</p>}
            <button className="btn">Send message</button>
          </form>
        </div>
      </section>
    </div>
  );
}
