import { useId } from 'react';
import FaithImage from './FaithImage';
import { photoFor, slugify } from '../lib/faiths';

const KEYS = [
  ['house|griha|vastu|ardas|home', 'house'], ['vivah|wedding|nikah|marriage|anand karaj', 'rings'],
  ['baptism|christening|snatra|navjote', 'water'], ['havan|jashan|fire', 'fire'],
  ['memorial|funeral|shraddh|fatiha|peace', 'candle'], ['katha|path|akhand|sukhmani|quran|khwani|book', 'book'],
  ['jaap|chant|paritta|mantra|vidhi|ritual', 'beads'], ['naming|namkaran|naam karan|aqiqah', 'heart'],
  ['online|video|live|counselling|virtual', 'screen'], ['puja|dua|blessing|prayer|thanksgiving', 'lamp'],
];
export const iconKey = (name = '', faith) => {
  const k = KEYS.find(([re]) => new RegExp(re, 'i').test(name));
  return k ? k[1] : faith?.slug === 'online' ? 'screen' : 'flower';
};

const GOLD = '#FFD166';
// Simple line-and-fill icons on a 100x100 canvas. w = main colour, c = accent (the faith colour).
function Icon({ k, c }) {
  const w = '#fff';
  switch (k) {
    case 'house': return (<g><polygon points="50,16 14,48 86,48" fill={w} /><rect x="22" y="48" width="56" height="36" fill={w} opacity=".92" /><rect x="43" y="60" width="14" height="24" rx="2" fill={c} /><circle cx="50" cy="38" r="5" fill={GOLD} /></g>);
    case 'rings': return (<g><circle cx="38" cy="58" r="22" fill="none" stroke={w} strokeWidth="7" /><circle cx="62" cy="58" r="22" fill="none" stroke={w} strokeWidth="7" /><polygon points="50,12 58,22 50,32 42,22" fill={GOLD} /></g>);
    case 'water': return (<g><path d="M50 12 Q80 46 80 64 A30 30 0 0 1 20 64 Q20 46 50 12Z" fill={w} /><path d="M36 66 A15 15 0 0 0 50 80" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" /></g>);
    case 'fire': return (<g><path d="M50 8 Q78 38 72 64 A22 22 0 0 1 28 64 Q26 44 40 32 Q40 46 50 50 Q58 30 50 8Z" fill={w} /><path d="M50 50 Q64 62 60 72 A10 10 0 0 1 40 72 Q38 62 50 50Z" fill={GOLD} /></g>);
    case 'candle': return (<g><path d="M50 12 Q62 28 50 42 Q38 28 50 12Z" fill={GOLD} /><rect x="40" y="44" width="20" height="38" rx="3" fill={w} /><rect x="26" y="82" width="48" height="7" rx="3" fill={w} opacity=".85" /></g>);
    case 'book': return (<g><path d="M50 28 Q30 18 10 26 V76 Q30 68 50 78Z" fill={w} /><path d="M50 28 Q70 18 90 26 V76 Q70 68 50 78Z" fill={w} opacity=".9" /><path d="M20 38 Q32 34 42 38 M20 50 Q32 46 42 50 M58 38 Q68 34 80 38 M58 50 Q68 46 80 50" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" /></g>);
    case 'beads': return (<g>{Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return <circle key={i} cx={50 + 30 * Math.cos(a)} cy={44 + 30 * Math.sin(a)} r="5.5" fill={w} />; })}<circle cx="50" cy="84" r="7" fill={GOLD} /><line x1="50" y1="74" x2="50" y2="78" stroke={w} strokeWidth="3" /></g>);
    case 'heart': return <path d="M50 84 C10 56 18 20 40 26 Q50 29 50 40 Q50 29 60 26 C82 20 90 56 50 84Z" fill={w} />;
    case 'screen': return (<g><rect x="12" y="22" width="76" height="50" rx="6" fill="none" stroke={w} strokeWidth="6" /><polygon points="43,36 43,58 63,47" fill={w} /><rect x="36" y="76" width="28" height="6" rx="3" fill={w} /></g>);
    case 'lamp': return (<g><path d="M16 58 Q50 96 84 58Z" fill={w} /><path d="M50 14 Q62 32 50 48 Q38 32 50 14Z" fill={GOLD} /><rect x="38" y="84" width="24" height="5" rx="2" fill={w} opacity=".85" /></g>);
    default: return (<g>{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="50" cy="28" rx="9" ry="17" fill={w} opacity=".92" transform={`rotate(${i * 45} 50 50)`} />)}<circle cx="50" cy="50" r="9" fill={GOLD} /></g>);
  }
}

// A ceremony picture: themed background + illustration, or a real photo (with a small icon badge) when the faith has one.
// To use your own picture for a ceremony, add client/public/faiths/<faith>/ceremonies/<ceremony-name>.jpg
export default function CeremonyArt({ name = '', faith, index = 0, className = '' }) {
  const id = useId().replace(/:/g, '');
  const t = faith?.theme || { p: '#12343B', d: '#0B1F23', s: '#EEF1EC' };
  const k = iconKey(name, faith);
  const photo = photoFor(faith, name, index);
  const own = faith && name ? `/faiths/${faith.slug}/ceremonies/${slugify(name)}.jpg` : null;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t.l || t.d} /><stop offset="1" stopColor={t.p} /></linearGradient>
          <pattern id={`p${id}`} width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="18" cy="18" r="2.2" fill="#fff" opacity=".13" /><circle cx="0" cy="0" r="2.2" fill="#fff" opacity=".13" /></pattern>
        </defs>
        <rect width="400" height="200" fill={`url(#g${id})`} /><rect width="400" height="200" fill={`url(#p${id})`} />
        <circle cx="330" cy="170" r="90" fill="#fff" opacity=".07" />
        {!photo && (<g transform="translate(200 100) scale(1.5) translate(-50 -50)"><circle className="art-glow" cx="50" cy="50" r="46" fill="#fff" opacity=".12" /><g style={{ filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.25))' }} className={['fire', 'candle', 'lamp'].includes(k) ? 'art-flame' : 'art-float'}><Icon k={k} c={t.p} /></g></g>)}
      </svg>
      {photo && <FaithImage src={photo.src} className={`absolute inset-0 h-full w-full ${photo.arch ? 'object-contain' : 'object-cover'}`} />}
      {own && <FaithImage src={own} className="absolute inset-0 h-full w-full object-cover" />}
      {photo && (<svg className="absolute bottom-2 left-2 h-9 w-9 rounded-full shadow" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill={t.p} /><g transform="translate(50 50) scale(.62) translate(-50 -50)"><Icon k={k} c={t.p} /></g></svg>)}
    </div>
  );
}
