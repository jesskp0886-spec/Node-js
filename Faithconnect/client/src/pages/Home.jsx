import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FAITHS, themeVars, faithByName, hashOf } from '../lib/faiths';
import CeremonyArt from '../components/CeremonyArt';
import FaithLogo from '../components/FaithLogo';
import FaithImage from '../components/FaithImage';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

const RELIGIONS = ['Hinduism', 'Islam', 'Christianity', 'Sikhism', 'Jainism', 'Buddhism', 'Zoroastrianism', 'Online / Virtual Services'];

export default function Home() {
  const [sp] = useSearchParams();
  const [f, setF] = useState(Object.fromEntries(sp));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const { data, isLoading } = useQuery({ queryKey: ['ceremonies', f], queryFn: async () => (await api.get('/ceremonies', { params: f })).data });

  return (
    <>
      <section className="mb-8 max-w-2xl">
        <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">A verified officiant for your tradition, language and city.</h1>
        <span className="ornament ornament-dark mt-4" aria-hidden="true" />
        <p className="mt-3 text-lg text-ink/80">Compare ceremony packages, see exactly which materials you need, and book a confirmed time.</p>
      </section>
      <section className="mb-8" aria-labelledby="traditions">
        <h2 id="traditions" className="mb-3 font-serif text-2xl">Choose your tradition</h2>
        <ul className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FAITHS.map((t) => (
            <li key={t.slug}><Link to={`/faith/${t.slug}`} style={{ ...themeVars(t.theme), background: `linear-gradient(135deg, ${t.theme.l}, ${t.theme.p})` }}
              className="tile relative flex h-28 items-end overflow-hidden rounded-md p-3 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-lamp">
              {t.tile ? <FaithImage src={t.tile} className="absolute inset-0 h-full w-full object-cover" /> : <FaithLogo slug={t.slug} className="tile-logo" />}
              <span className="absolute inset-0" style={{ background: `linear-gradient(to top, ${t.theme.d}99, transparent 70%)` }} />
              <span className="relative font-serif text-lg leading-tight">{t.name}</span></Link></li>))}
        </ul>
      </section>
      <div className="panel mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <select className="field" defaultValue={f.religion || ''} onChange={set('religion')}><option value="">All faiths</option>{RELIGIONS.map((r) => <option key={r}>{r}</option>)}</select>
        <input className="field" placeholder="Denomination / sect" onChange={set('denomination')} />
        <input className="field" placeholder="Language" onChange={set('language')} />
        <input className="field" placeholder="Pin code" maxLength={6} onChange={set('pinCode')} />
        <input className="field" placeholder="Search ceremony" onChange={set('q')} />
        <select className="field" onChange={set('sort')}><option value="rating">Top rated</option><option value="price">Lowest price</option></select>
      </div>
      {isLoading ? <p>Loading ceremonies…</p> : !data?.items.length ? (
        <p className="panel">No ceremonies match these filters yet. Try removing the pin code or denomination.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((c) => (
            <li key={c._id}><Link to={`/ceremonies/${c._id}`} className="panel block h-full overflow-hidden hover:border-ink">
              <CeremonyArt name={c.categoryId?.name || c.title} faith={faithByName(c.religion)} index={hashOf(c.title)} className="-mx-5 -mt-5 mb-3 h-36" />
              <p className="text-sm text-plum">{c.religion}{c.denomination && `, ${c.denomination}`}</p>
              <h2 className="font-serif text-xl">{c.title}</h2>
              <p className="mt-1 text-sm">{c.providerId?.displayName} · {c.providerId?.experienceYears} yrs · {c.providerId?.ratingSummary?.avg || 'New'}★</p>
              <p className="mt-3 font-medium">From ₹{Math.min(...c.packages.map((p) => p.price)).toLocaleString('en-IN')}</p>
            </Link></li>
          ))}
        </ul>
      )}
    </>
  );
}
