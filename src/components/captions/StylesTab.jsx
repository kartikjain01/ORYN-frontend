import { useEffect, useRef, useState } from 'react';
import { Check, Play } from 'lucide-react';
import { CAPTION_STYLES } from './captionConfig';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/* The clip is only mounted while it plays, so at most one video exists at a time. */
function StyleCard({ style, selected, playing, onSelect, onPlay, onStop }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!playing || !ref.current) return;
    const io = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) onStop(); });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [playing, onStop]);

  const position = { objectPosition: `50% ${style.focusY}%` };
  return (
    <div ref={ref}
      onPointerEnter={e => { if (e.pointerType === 'mouse' && !reduced) onPlay(); }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') onStop(); }}
      className={`relative rounded-xl bg-white transition-all duration-200 ${selected ? 'ring-2 ring-blue-500 shadow-[0_4px_16px_rgba(59,130,246,0.16)]' : 'ring-1 ring-slate-200/80 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(15,23,42,0.08)]'}`}>
      <button type="button" role="radio" aria-checked={selected} onClick={onSelect}
        className="block w-full text-left rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">
        <span className="relative block aspect-video overflow-hidden rounded-t-xl bg-black">
          <img src={style.poster} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" style={position} />
          {playing && (
            <video src={style.demoVideo} poster={style.poster} autoPlay muted loop playsInline aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover" style={position} />
          )}
          {selected && (
            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center shadow">
              <Check size={11} strokeWidth={3} className="text-white" aria-hidden="true" />
            </span>
          )}
        </span>
        <span className="block px-2.5 py-2">
          <span className="block text-[12px] font-bold text-slate-800 truncate">{style.name}</span>
          <span className="block text-[10.5px] text-slate-500 truncate" title={style.preview}>{style.preview}</span>
        </span>
      </button>
      {!playing && (
        <button type="button" onClick={onPlay} aria-label={`Play ${style.name} preview`}
          className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-white/20 ring-1 ring-white/30 flex items-center justify-center text-white hover:bg-white/35 outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
          <Play size={10} className="ml-0.5" fill="currentColor" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default function StylesTab({ value, onChange, disabled }) {
  const [playingId, setPlayingId] = useState(null);
  const [stop] = useState(() => () => setPlayingId(null));
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <div role="radiogroup" aria-label="Caption style" className="grid grid-cols-2 gap-3 p-0.5">
        {CAPTION_STYLES.map(s => (
          <StyleCard key={s.id} style={s} selected={value === s.id} playing={playingId === s.id}
            onSelect={() => onChange(s.id)} onPlay={() => setPlayingId(s.id)} onStop={stop} />
        ))}
      </div>
    </fieldset>
  );
}
