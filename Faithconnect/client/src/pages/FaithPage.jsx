import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { FAITHS, themeVars } from '../lib/faiths';
import FaithImage from '../components/FaithImage';
import CeremonyArt from '../components/CeremonyArt';
import Motif, { Motes } from '../components/Motif';
import FaithLogo from '../components/FaithLogo';
import useReveal from '../lib/useReveal';

const STEPS = [
  ['Discover', 'Filter by tradition, denomination and language in your city.'],
  ['Select a package', 'Compare Officiant Only with Officiant + Material Kit and read the material checklist.'],
  ['Check availability', 'Pick a date and time slot that the officiant has open.'],
  ['Pay and confirm', 'Pay securely (demo checkout) and receive your 4-digit arrival code.'],
  ['Ceremony', 'The officiant arrives and enters your code to begin and complete the ceremony.'],
  ['Review', 'Rate your experience after the ceremony.'],
];

export default function FaithPage() {
  const { slug } = useParams();
  const f = FAITHS.find((x) => x.slug === slug);
  const { data: cats = [] } = useQuery({ queryKey: ['cats'], queryFn: async () => (await api.get('/categories')).data });
  const { data: live } = useQuery({ queryKey: ['faith', f?.name], enabled: !!f, queryFn: async () => (await api.get('/ceremonies', { params: { religion: f.name } })).data });
  useReveal([slug, cats.length, live?.items?.length]);
  useEffect(() => {
    if (!f) return;
    const r = document.documentElement.style, t = f.theme;
    r.setProperty('--bg1', t.b1); r.setProperty('--bg2', t.b2); r.setProperty('--s', t.s);
    return () => ['--bg1', '--bg2', '--s'].forEach((k) => r.removeProperty(k));
  }, [f]);
  if (!f) return <p>We could not find that tradition. <Link className="underline" to="/">Back to home</Link></p>;

  const mine = cats.filter((c) => c.religion === f.name);
  const { photos = [], about } = f.images;
  const link = (extra = '') => `/browse?religion=${encodeURIComponent(f.name)}${extra}`;

  return (
    <div style={{ ...themeVars(f.theme), color: f.theme.d }} className="space-y-14">
      {/* Hero */}
      <section className="hero relative -mt-2 flex min-h-[420px] items-center overflow-hidden rounded-md"
        style={{ background: `radial-gradient(circle at 80% 45%, ${f.theme.l}, transparent 60%), linear-gradient(135deg, ${f.theme.s}, ${f.theme.l})` }}>
        <div className="halo" aria-hidden="true" />
        <Motif k={f.motif} className="hero-motif" />
        <Motif k={f.motif} className="hero-motif hero-motif-inner" />
        <FaithLogo slug={f.slug} className="hero-logo" main={f.theme.d} accent={f.theme.p} />
        <Motes />
        <div className="relative max-w-xl p-8 text-[var(--d)] sm:p-12">
          <p className="rise greet font-serif text-lg italic" style={{ '--i': 0 }}>{f.greeting}</p>
          <span className="ornament rise" style={{ '--i': 1 }} aria-hidden="true" />
          <p className="rise mb-2 text-sm font-medium uppercase tracking-[.25em] opacity-90" style={{ '--i': 2 }}>{f.name}</p>
          <h1 className="rise font-serif text-3xl leading-tight sm:text-5xl" style={{ '--i': 3 }}>{f.heading}</h1>
          <p className="rise mt-4 text-[var(--d)]/85" style={{ '--i': 4 }}>{f.intro}</p>
          <div className="rise mt-6 flex flex-wrap gap-3" style={{ '--i': 5 }}>
            <Link to={link()} className="glow-btn inline-flex rounded-md bg-[var(--p)] px-5 py-2.5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">Find {f.officiant}</Link>
            <a href="#how" className="inline-flex rounded-md border border-[var(--d)] px-5 py-2.5 text-sm font-semibold text-[var(--d)] hover:bg-white/50">How booking works</a>
          </div>
        </div>
      </section>

      {/* About */}
      <section data-reveal className="reveal grid items-center gap-8 rounded-md p-6 sm:p-10 md:grid-cols-2" style={{ background: f.theme.s }}>
        <div>
          <h2 className="font-serif text-3xl text-[var(--d)]">Trusted {f.officiant}, in your language and tradition</h2>
          <p className="mt-3 max-w-prose text-[var(--d)]/80">Every officiant is verified by our team, with identity proof and institutional certificates checked before they can take bookings. Packages show clear prices, duration and the exact materials you need.</p>
          <ul className="mt-4 space-y-1 text-sm text-[var(--d)]">
            <li>Filter by denomination, regional custom and language</li>
            <li>Officiant only, or with a full material kit</li>
            <li>Confirmed time slots and secure online payment</li>
          </ul>
          <p className="mt-5 text-3xl font-semibold text-[var(--p)]">{live?.total ?? 0}<span className="ml-2 text-sm font-normal text-[var(--d)]">ceremonies available now</span></p>
        </div>
        {about ? <FaithImage src={about} className="mx-auto max-h-[380px] rounded-md object-contain" /> : photos[0] && <FaithImage src={photos[0]} className="max-h-[320px] w-full rounded-md object-cover" />}
      </section>

      {/* Ceremonies */}
      <section data-reveal className="reveal">
        <h2 className="font-serif text-3xl">Ceremonies and services</h2><span className="ornament ornament-dark" aria-hidden="true" />
        <p className="mb-5 mt-1 text-[var(--d)]/70">Choose a ceremony to see the officiants who perform it.</p>
        {!mine.length ? <p className="panel">Ceremonies for this tradition will appear here once an admin adds them.</p> : (
          <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((c, i) => (
              <li key={c._id}>
                <Link to={link(`&category=${c._id}`)} className="card-lift group block h-full overflow-hidden rounded-md border border-line bg-[var(--s)] hover:border-[var(--p)]">
                  <CeremonyArt name={c.name} faith={f} index={i} className="h-44" />
                  <div className="p-4"><h3 className="font-serif text-xl">{c.name}</h3><p className="mt-1 text-sm text-[var(--p)] group-hover:underline">See {f.officiant}</p></div>
                </Link>
              </li>))}
          </ul>)}
      </section>

      {/* Photo strip */}
      {photos.length > 1 && (
        <section><div className={`grid gap-3 ${photos.length > 2 ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-2'}`}>
          {photos.map((p) => <FaithImage key={p} src={p} className="h-44 w-full rounded-md object-cover sm:h-56" />)}</div></section>)}

      {/* Live listings */}
      <section data-reveal className="reveal">
        <h2 className="mb-4 font-serif text-3xl">Book now</h2>
        {!live?.items?.length ? <p className="panel">No ceremonies are listed yet. Officiants are joining soon.</p> : (
          <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {live.items.slice(0, 6).map((c) => (
              <li key={c._id}><Link to={`/ceremonies/${c._id}`} className="panel card-lift block h-full hover:border-[var(--p)]">
                <p className="text-sm text-[var(--p)]">{c.denomination}</p><h3 className="font-serif text-xl">{c.title}</h3>
                <p className="mt-1 text-sm">{c.providerId?.displayName} · {c.providerId?.experienceYears} yrs</p>
                <p className="mt-3 font-medium">From ₹{Math.min(...c.packages.map((p) => p.price)).toLocaleString('en-IN')}</p></Link></li>))}
          </ul>)}
      </section>

      {/* How it works */}
      <section id="how" data-reveal className="reveal how relative overflow-hidden rounded-md border border-[var(--p)]/30 p-6 text-[var(--d)] sm:p-10" style={{ background: `linear-gradient(135deg, ${f.theme.s}, ${f.theme.l})` }}>
        <Motif k={f.motif} className="how-motif" /><h2 className="relative font-serif text-3xl">How booking works</h2><span className="ornament" aria-hidden="true" />
        <ol className="stagger relative mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--p)] font-semibold text-white pulse-ring">{i + 1}</span>
              <span><b>{t}</b><br /><span className="text-sm text-[var(--d)]/80">{d}</span></span></li>))}
        </ol>
      </section>

      {/* Provider CTA */}
      <section data-reveal className="reveal flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-[var(--s)] p-6">
        <div><h2 className="font-serif text-2xl">Are you one of our {f.officiant}?</h2><p className="text-sm">Join FaithConnect to manage your calendar, bookings and payouts in one place.</p></div>
        <Link to="/register" className="btn" style={{ background: f.theme.p }}>Join as an officiant</Link>
      </section>
    </div>
  );
}
