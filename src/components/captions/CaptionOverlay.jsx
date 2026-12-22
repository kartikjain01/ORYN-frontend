import { useMemo } from 'react';
import { useClock } from './usePlayer';
import { groupWords, wordIndexAt } from './captionWords';
import { FONT_OPTIONS, FONT_SIZE } from './captionConfig';

/* Browser approximation of each preset (fonts, sizes, case and highlight taken from
   styles/*.py). It shows style changes instantly; the exported video is always
   rendered by the backend. size = em px on a 1920 px tall frame, or with `short`,
   on a 1080 px short side. */
const LOOKS = {
  capcut: { font: 'Noto Sans', weight: 400, size: 65, glow: 'rgba(255,255,255,.55)' },
  hormozi: { font: 'Noto Sans', weight: 800, size: 65, upper: true, key: 'color', follow: true },
  podcast: { font: 'Noto Sans', weight: 700, size: 65, key: 'box', follow: true },
  cinematic_multilayer: { font: 'Montserrat', weight: 700, size: 58, key: 'color', big: 1.7 },
  glass: { font: 'Montserrat', weight: 800, size: 64, upper: true, frame: 'glass' },
  bold_keyword_pop: { font: 'Anton', weight: 400, size: 96, upper: true, key: 'color', outline: true },
  karaoke_highlight: { font: 'Montserrat', weight: 700, size: 78, key: 'color', follow: true, outline: true },
  cinematic_editorial: { font: 'Playfair Display', weight: 400, size: 76, key: 'color', italic: true },
  highlighter_marker: { font: 'Poppins', weight: 800, size: 84, upper: true, key: 'marker' },
  two_tone_punch: { font: 'Anton', weight: 400, size: 78, upper: true, key: 'color', big: 1.7 },
  neon_glow: { font: 'Poppins', weight: 700, size: 80, upper: true, neon: true },
  minimal_subtitle: { font: 'Inter', weight: 500, size: 64, frame: 'soft' },
  floating_word_blocks: { font: 'Poppins', weight: 700, size: 76, upper: true, blocks: ['#7c3aed', '#2563eb'], key: 'box' },
  editorial_collage: { font: 'Montserrat', weight: 700, size: 50, upper: true, blocks: ['#f4ede0', '#f4ede0'], blockText: '#1f1a15', key: 'paper' },
  typewriter: { font: 'JetBrains Mono', weight: 500, size: 60, frame: 'terminal', typed: true },
  kinetic_typography: { font: 'Montserrat', weight: 900, size: 88, upper: true, key: 'color', outline: true },
  hero_word: { font: 'Anton', weight: 400, size: 64, upper: true, key: 'color', big: 1.9 },
  documentary: { font: 'Lora', weight: 500, size: 50, short: true, key: 'color', italic: true },
  focus_line: { font: 'Inter', weight: 500, size: 46, short: true, key: 'underline', follow: true, frame: 'soft' },
  speaker_sync: { font: 'Inter', weight: 500, size: 44, short: true, frame: 'soft', speaker: true },
};

const FRAMES = {
  soft: { background: 'rgba(12,16,24,.55)', borderRadius: '.35em', padding: '.25em .6em' },
  terminal: { background: 'rgba(6,24,14,.72)', borderRadius: '.25em', padding: '.35em .6em' },
  glass: { background: 'rgba(255,255,255,.16)', border: '1px solid rgba(255,255,255,.35)', backdropFilter: 'blur(8px)', borderRadius: '999px', padding: '.2em .8em' },
};

const SAMPLE = { hindi: 'यह आपका कैप्शन है', hinglish: 'Yeh aapka caption hai', default: 'This is your caption' };
const DEVANAGARI = /[\u0900-\u097F]/;

const keyIndex = group => {
  const last = group[group.length - 1];
  if (last.word.length >= 4) return last.index;
  return group.reduce((best, w) => (w.word.length >= best.word.length ? w : best)).index;
};

function wordStyle(look, isKey, color, highlight, n) {
  const s = {};
  if (look.blocks) Object.assign(s, { background: look.blocks[n % 2], color: look.blockText || color, borderRadius: '.18em', padding: '0 .28em' });
  if (!isKey) return s;
  if (look.key === 'color') s.color = highlight;
  if (look.key === 'marker') Object.assign(s, { background: highlight, color: '#111', padding: '0 .15em', borderRadius: '.1em' });
  if (look.key === 'box') Object.assign(s, { background: highlight, padding: '0 .2em', borderRadius: '.18em' });
  if (look.key === 'paper') Object.assign(s, { background: '#1f1a15', color: '#f4ede0', fontFamily: '"Playfair Display", serif', fontStyle: 'italic', textTransform: 'none' });
  if (look.key === 'underline') s.boxShadow = `0 .12em 0 -0.03em ${highlight}`;
  if (look.italic) s.fontStyle = 'italic';
  if (look.big) Object.assign(s, { fontSize: `${look.big}em`, flexBasis: '100%', lineHeight: 1.05 });
  return s;
}

export default function CaptionOverlay({ clock, words, language, style, custom, width, height }) {
  const look = LOOKS[style.id] || LOOKS.capcut;
  const sample = !words.length;
  const source = useMemo(() => (sample
    ? (SAMPLE[language] || SAMPLE.default).split(' ').map((word, i) => ({ word, start: i, end: i + 1 }))
    : words), [sample, words, language]);

  const limit = custom.maxWords ?? style.maxWords?.default ?? 4;
  // Speech reaches most presets in chunks of up to 4 words; long-form presets re-join sentences.
  const groups = useMemo(() => groupWords(source, look.short ? limit : Math.min(limit, 4)), [source, limit, look.short]);
  const index = useClock(clock, s => (sample ? -1 : wordIndexAt(source, s.time)));
  const finished = useClock(clock, s => !sample && index >= 0 && s.time > source[index].end + 0.6);

  const group = sample ? groups[0] : groups.find(g => index >= g[0].index && index <= g[g.length - 1].index);
  if (!group || finished || !width) return null;

  const base = look.short ? (look.size * Math.min(width, height)) / 1080 : (look.size * height) / 1920;
  const fontSize = base * (custom.fontMode === 'manual' ? custom.fontSize / FONT_SIZE.base : 1);
  const hindi = group.some(w => DEVANAGARI.test(w.word));
  const color = custom.textColor || style.text;
  const highlight = custom.highlightColor || style.highlight || color;
  const picked = FONT_OPTIONS.find(f => f.value === custom.fontName)?.css;
  const active = look.follow ? (sample ? group[1].index : index) : keyIndex(group);

  const shadows = [];
  if (look.neon) shadows.push(`0 0 .12em ${highlight}`, `0 0 .35em ${highlight}`);
  if (look.glow) shadows.push(`0 0 .3em ${look.glow}`);
  if (look.outline) shadows.push('0 .05em .02em #000', '.04em 0 0 #000', '-.04em 0 0 #000', '0 -.04em 0 #000');
  if (!look.blocks) shadows.push('0 .06em .18em rgba(0,0,0,.55)');

  return (
    <div aria-hidden="true" data-caption-overlay className="absolute inset-x-0 flex justify-center pointer-events-none"
      style={{ top: { top: '21.9%', center: '50%', bottom: '93%' }[custom.position], transform: `translateY(${custom.position === 'bottom' ? '-100%' : '-50%'})` }}>
      <div style={{
        fontFamily: `"${picked || look.font}", "Noto Sans Devanagari", "Noto Sans", sans-serif`,
        fontWeight: hindi ? 700 : look.weight, fontSize, color, lineHeight: hindi ? 1.45 : 1.2,
        textTransform: look.upper ? 'uppercase' : 'none', textShadow: shadows.join(', '), maxWidth: '84%',
        ...(look.frame ? FRAMES[look.frame] : {}),
      }}>
        {look.speaker && <span style={{ color: '#00d6c3', fontWeight: 700, fontSize: '.8em' }}>SPEAKER 1</span>}
        <div className="flex flex-wrap justify-center" style={{ columnGap: '.27em', rowGap: look.blocks ? '.15em' : 0, textAlign: 'center' }}>
          {group.map((w, n) => (
            <span key={w.index} style={{ ...wordStyle(look, w.index === active && !!look.key, color, highlight, n), visibility: look.typed && !sample && w.index > index ? 'hidden' : 'visible' }}>
              {w.word}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
