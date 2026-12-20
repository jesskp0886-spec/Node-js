import Motif from './Motif';

// Calm, slow background: drifting petals, soft glowing lights and two huge faint mandalas.
export default function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <Motif k="lotus" className="amb-mandala" style={{ left: '-14vmax', top: '8vh', width: '46vmax', height: '46vmax' }} />
      <Motif k="star8" className="amb-mandala amb-rev" style={{ right: '-16vmax', bottom: '-10vh', width: '52vmax', height: '52vmax' }} />
      {Array.from({ length: 5 }, (_, i) => (
        <span key={'o' + i} className="amb-orb" style={{ left: `${10 + i * 20}%`, top: `${15 + ((i * 29) % 60)}%`, '--w': `${i * -2.3}s`, '--d': `${7 + i}s` }} />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <span key={'p' + i} className="amb-petal" style={{ '--x': `${(i * 23 + 7) % 100}%`, '--s': `${10 + (i % 4) * 4}px`, '--d': `${16 + (i % 5) * 3}s`, '--w': `${-i * 2.4}s` }} />
      ))}
    </div>
  );
}
