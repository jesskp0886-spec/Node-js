// Sacred-geometry line motifs, one per tradition. Drawn in currentColor on a 100x100 canvas.
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 0.7, strokeLinecap: 'round' };
const petals = (n, rx, ry, cy, r = 0) => Array.from({ length: n }, (_, i) => <ellipse key={i + 'p' + r} cx="50" cy={cy} rx={rx} ry={ry} transform={`rotate(${(i * 360) / n + r} 50 50)`} />);
const rays = (n, r1, r2) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <line key={i} x1={50 + r1 * Math.cos(a)} y1={50 + r1 * Math.sin(a)} x2={50 + r2 * Math.cos(a)} y2={50 + r2 * Math.sin(a)} />; });

function Shape({ k }) {
  switch (k) {
    case 'star8': return (<g><rect x="20" y="20" width="60" height="60" /><rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" /><circle cx="50" cy="50" r="30" /><circle cx="50" cy="50" r="14" /><circle cx="50" cy="50" r="46" />{rays(8, 14, 30)}</g>);
    case 'wheel': return (<g><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="34" /><circle cx="50" cy="50" r="8" />{rays(8, 8, 34)}{petals(8, 5, 8, 14)}</g>);
    case 'cross': return (<g><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="36" /><path d="M44 14h12v30h30v12H56v30H44V56H14V44h30z" />{rays(24, 38, 46)}</g>);
    case 'chakra': return (<g><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="30" /><circle cx="50" cy="50" r="22" />{rays(16, 30, 44)}<path d="M50 28 L56 50 L50 72 L44 50Z" /></g>);
    case 'flame': return (<g><circle cx="50" cy="50" r="44" /><path d="M50 10 Q78 40 72 64 A22 22 0 0 1 28 64 Q26 44 40 32 Q40 46 50 50 Q58 30 50 10Z" /><path d="M50 50 Q64 62 60 72 A10 10 0 0 1 40 72 Q38 62 50 50Z" />{rays(20, 40, 46)}</g>);
    case 'orb': return (<g>{[10, 18, 26, 34, 42].map((r) => <circle key={r} cx="50" cy="50" r={r} />)}{rays(12, 10, 46)}</g>);
    default: return (<g><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="12" />{petals(12, 7, 17, 30)}{petals(12, 5, 12, 32, 15)}{petals(6, 9, 20, 24, 0)}</g>); // lotus mandala
  }
}

export default function Motif({ k = "lotus", className = "", style }) {
  return <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true" {...S}><Shape k={k} /></svg>;
}

// Slowly rising points of light, like sparks above a diya.
export function Motes({ n = 16 }) {
  return (
    <div className="motes" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ '--x': `${(i * 37 + 11) % 100}%`, '--s': `${3 + (i % 4)}px`, '--d': `${9 + (i % 5) * 2}s`, '--w': `${-(i * 1.7)}s` }} />
      ))}
    </div>
  );
}
