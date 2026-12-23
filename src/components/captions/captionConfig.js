/* Caption generator configuration.
   Style ids, defaults and ranges mirror the caption backend (styles/*.py and
   studio/oryn_compat.py). maxWords.default is the preset's own default: it is
   displayed but not sent, so the backend stays the source of truth. */

// focusY = where the caption sits in the portrait clip, so the landscape card crop shows it.
const STYLE_FOCUS_Y = {
  capcut: 50, hormozi: 73, podcast: 84, minimal_subtitle: 72, glass: 72, focus_line: 72,
  documentary: 70, cinematic_editorial: 68, hero_word: 67, speaker_sync: 67, cinematic_multilayer: 64,
};

const words = (def, min = 1, max = 8) => ({ default: def, min, max });

/* maxWords null: the style has no word limit control in the backend.
   highlight '': the style has no highlight colour in the backend. */
export const CAPTION_STYLES = [
  { id: 'capcut', name: 'CapCut', preview: 'Soft glowing words, centred and clean', text: '#f8f8f8', highlight: '', maxWords: null },
  { id: 'hormozi', name: 'Hormozi', preview: 'Bold caps, active word in yellow', text: '#f5f5f5', highlight: '#ffd84d', maxWords: null },
  { id: 'podcast', name: 'Podcast', preview: 'Highlighted line for talking heads', text: '#66ccff', highlight: '#0099ff', maxWords: null },
  { id: 'cinematic_multilayer', name: 'Cinematic Multilayer', preview: 'Layered lines around a focus word', text: '#ffffff', highlight: '#ffe14d', maxWords: words(6) },
  { id: 'glass', name: 'Glass', preview: 'Liquid glass capsule over the video', text: '#ffffff', highlight: '', maxWords: words(4, 2, 5) },
  { id: 'bold_keyword_pop', name: 'Bold Keyword Pop', preview: 'Heavy type, key word pops in colour', text: '#ffffff', highlight: '#d0ff41', maxWords: words(5) },
  { id: 'karaoke_highlight', name: 'Word-by-Word Karaoke', preview: 'Each word lights up as it is spoken', text: '#ffffff', highlight: '#ffdd00', maxWords: words(5) },
  { id: 'cinematic_editorial', name: 'Cinematic Editorial', preview: 'Elegant serif with slow fades', text: '#f5f1e8', highlight: '#e5c49a', maxWords: words(5) },
  { id: 'highlighter_marker', name: 'Highlighter Marker', preview: 'Marker stroke behind the key word', text: '#ffffff', highlight: '#e6ff41', maxWords: words(5) },
  { id: 'two_tone_punch', name: 'Two-Tone Punch', preview: 'Setup line, then a huge punch word', text: '#ffffff', highlight: '#ff4141', maxWords: words(5) },
  { id: 'neon_glow', name: 'Neon Glow', preview: 'Glowing neon with soft bloom', text: '#ffffff', highlight: '#00bfff', maxWords: words(5) },
  { id: 'minimal_subtitle', name: 'Minimal Subtitle', preview: 'Clean subtitles in a soft box', text: '#ffffff', highlight: '', maxWords: words(8) },
  { id: 'floating_word_blocks', name: 'Floating Word Blocks', preview: 'Colourful blocks with spring motion', text: '#ffffff', highlight: '#ff3d6e', maxWords: words(5) },
  { id: 'editorial_collage', name: 'Editorial Collage', preview: 'Paper cut-outs and hand-drawn notes', text: '#f4ede0', highlight: '', maxWords: words(6) },
  { id: 'typewriter', name: 'Typewriter', preview: 'Typed in sync with speech', text: '#86efac', highlight: '#86efac', maxWords: words(8) },
  { id: 'kinetic_typography', name: 'Kinetic Typography', preview: 'Every word animates to the rhythm', text: '#ffffff', highlight: '#ffd23f', maxWords: words(5) },
  { id: 'hero_word', name: 'Hero Word', preview: 'One dominant word, cinematic zoom', text: '#ffffff', highlight: '#ffdc64', maxWords: words(5, 1, 7) },
  { id: 'documentary', name: 'Documentary', preview: 'Calm serif, key words turn gold', text: '#f8f5ed', highlight: '#e8bd72', maxWords: words(12, 6, 16) },
  { id: 'focus_line', name: 'Focus Line', preview: 'Underline follows each spoken word', text: '#ffffff', highlight: '#00e5d4', maxWords: words(10, 4, 14) },
  { id: 'speaker_sync', name: 'Speaker Sync', preview: 'Speaker names for interviews', text: '#ffffff', highlight: '', maxWords: words(10, 3, 14) },
].map(s => ({
  ...s,
  demoVideo: `/demos/styles/${s.id}.mp4`,
  poster: `/demos/styles/${s.id}.jpg`,
  focusY: STYLE_FOCUS_Y[s.id] ?? 61,
}));

const STYLE_BY_ID = Object.fromEntries(CAPTION_STYLES.map(s => [s.id, s]));
export const getStyle = id => STYLE_BY_ID[id] || CAPTION_STYLES[0];

/* Readable name for any stored style id, including ids from older projects. */
export const styleName = id => {
  if (!id) return 'Default';
  if (STYLE_BY_ID[id]) return STYLE_BY_ID[id].name;
  return String(id).replace(/[_-]+/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase());
};

export const LANGUAGES = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'english', label: 'English' },
  { value: 'hindi', label: 'Hindi (Devanagari)' },
  { value: 'hinglish', label: 'Hinglish (Romanized Hindi)' },
];

export const ENGINES = [
  { value: 'small', label: 'Whisper Small', desc: 'Fast processing for everyday videos.' },
  { value: 'medium', label: 'Whisper Medium', desc: 'Balanced speed and transcription accuracy.' },
  { value: 'large-v3', label: 'Whisper Large v3', desc: 'Highest accuracy with longer processing time.' },
];

/* Shown until an engine is picked by hand: the backend then chooses it for the spoken
   language (pipeline/model_config.py) and reports the one it used. */
export const recommendedEngine = language => (language === 'hindi' || language === 'hinglish' ? 'medium' : 'small');

export const FRAME_RATES = [
  { value: 'source', label: 'Source FPS', desc: 'Fast draft' },
  { value: 30, label: '30 FPS', desc: 'High quality' },
  { value: 60, label: '60 FPS', desc: 'Smoothest animation' },
];

export const FONT_OPTIONS = [
  { value: '', label: 'Default', desc: 'Style default font' },
  { value: 'Montserrat ExtraBold', label: 'Montserrat', desc: 'Bold & impactful', css: 'Montserrat' },
  { value: 'Bebas Neue', label: 'Bebas Neue', desc: 'Tall condensed', css: 'Bebas Neue' },
  { value: 'Caveat', label: 'Caveat', desc: 'Handwritten casual', css: 'Caveat' },
  { value: 'Shadows Into Light', label: 'Shadows', desc: 'Hand-drawn light', css: 'Shadows Into Light' },
  { value: 'Permanent Marker', label: 'Marker', desc: 'Marker graffiti', css: 'Permanent Marker' },
  { value: 'Inter', label: 'Inter', desc: 'Clean modern sans', css: 'Inter' },
  { value: 'Playfair Display', label: 'Playfair', desc: 'Elegant serif', css: 'Playfair Display' },
];

export const EXTRA_COLORS = [
  { id: '#ffffff', name: 'White' }, { id: '#e2e8f0', name: 'Silver' }, { id: '#ffff00', name: 'Yellow' },
  { id: '#ffe000', name: 'Gold' }, { id: '#ffa500', name: 'Orange' }, { id: '#ff6b6b', name: 'Red' },
  { id: '#ff0000', name: 'Bright Red' }, { id: '#ff69b4', name: 'Pink' }, { id: '#ff80d5', name: 'Hot Pink' },
  { id: '#a78bfa', name: 'Purple' }, { id: '#8b5cf6', name: 'Violet' }, { id: '#3b82f6', name: 'Blue' },
  { id: '#66ccff', name: 'Sky Blue' }, { id: '#00ffff', name: 'Cyan' }, { id: '#00ff88', name: 'Mint' },
  { id: '#22c55e', name: 'Green' }, { id: '#84cc16', name: 'Lime' }, { id: '#64748b', name: 'Slate' },
  { id: '#1e293b', name: 'Dark' }, { id: '#000000', name: 'Black' },
];

/* Font size scale used by the backend: 22 = 100 % of the style's own size. */
export const FONT_SIZE = { min: 12, max: 48, base: 22 };

/* '' / 0 / null = use the style's own default. */
export const DEFAULT_CUSTOM = {
  textColor: '', highlightColor: '', fontName: '',
  fontMode: 'auto', fontSize: FONT_SIZE.base,
  maxWords: null, position: 'bottom',
};

export const LIMITS = { maxBytes: 200 * 1024 * 1024, maxSeconds: 120 };
export const ACCEPTED = 'video/*,.mp4,.webm,.mov,.mkv,.m4v';
export const ACCEPTED_EXT = /\.(mp4|m4v|webm|mov|mkv|3gp|avi)$/i;

export const formatTime = secs => {
  if (!secs || !isFinite(secs)) return '0:00';
  return `${Math.floor(secs / 60)}:${Math.floor(secs % 60).toString().padStart(2, '0')}`;
};

/* Real stages of an update; captions are not transcribed again. */
export const RERENDER_STAGE = {
  uploading: 'Uploading the original video…', applying: 'Applying transcript changes…', timing: 'Updating caption timing…',
  animating: 'Preparing animations…', rendering: 'Rendering updated video…', finalising: 'Finalising video…',
};
