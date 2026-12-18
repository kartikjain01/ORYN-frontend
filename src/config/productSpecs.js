/* ============================================================
   PRODUCT SPECIFICATIONS — single source of truth

   Every public-facing number (voices, languages, limits, styles,
   formats) must come from this file. Do not hard-code these values
   in page copy.

   Provenance (verified 2026-12-18):
   - Live Gradio API schemas: GET <space>/gradio_api/info for
       voice-gen space  → generate_tts, clone_*, editor_* endpoints
       caption space    → generate, transcribe endpoints
   - Frontend validation in the registered tool pages
     (src/pages/*Page.jsx) and public demos (src/pages/landing/*).
   - Guest limits in src/lib/guestLimiter.js (client-side, per browser).

   When a backend or validation value changes, change it here AND in
   the validating component (the tool pages import the shared limits
   from this file where it was safe to do so).
   ============================================================ */

export const SPECS_VERIFIED_ON = '2026-12-18';

/* ---------- Tool availability ---------- */
export const TOOL_STATUS = {
  AVAILABLE: 'available',
  PLANNED: 'planned',
};

/* ---------- Text to speech ---------- */
/* Voices exposed in the registered workspace UI. The backend also
   accepts a 14th id ("nicole"), but it is not offered in the app, so it
   is not counted publicly. */
export const TTS_VOICES = [
  { id: 'bella', name: 'Bella', gender: 'Female', language: 'en' },
  { id: 'sarah', name: 'Sarah', gender: 'Female', language: 'en' },
  { id: 'nova', name: 'Nova', gender: 'Female', language: 'en' },
  { id: 'sky', name: 'Sky', gender: 'Female', language: 'en' },
  { id: 'michael', name: 'Michael', gender: 'Male', language: 'en' },
  { id: 'echo', name: 'Echo', gender: 'Male', language: 'en' },
  { id: 'adam', name: 'Adam', gender: 'Male', language: 'en' },
  { id: 'eric', name: 'Eric', gender: 'Male', language: 'en' },
  { id: 'liam', name: 'Liam', gender: 'Male', language: 'en' },
  { id: 'omega', name: 'Omega', gender: 'Male', language: 'hi' },
  { id: 'psi', name: 'Psi', gender: 'Male', language: 'hi' },
  { id: 'alpha', name: 'Alpha', gender: 'Female', language: 'hi' },
  { id: 'beta', name: 'Beta', gender: 'Female', language: 'hi' },
];

export const TTS_DEMO_VOICE_IDS = ['michael', 'bella', 'omega', 'alpha'];

export const LANGUAGE_NAMES = {
  en: 'English', hi: 'Hindi', es: 'Spanish', fr: 'French', de: 'German',
  it: 'Italian', pt: 'Portuguese', pl: 'Polish', tr: 'Turkish', ru: 'Russian',
  nl: 'Dutch', cs: 'Czech', ar: 'Arabic', 'zh-cn': 'Chinese (Simplified)',
  ja: 'Japanese', hu: 'Hungarian', ko: 'Korean',
};

export const TTS = {
  languages: ['en', 'hi'],
  voiceCount: TTS_VOICES.length,
  englishVoiceCount: TTS_VOICES.filter(v => v.language === 'en').length,
  hindiVoiceCount: TTS_VOICES.filter(v => v.language === 'hi').length,
  demoVoiceCount: TTS_DEMO_VOICE_IDS.length,
  maxCharsRegistered: 2000,
  maxCharsDemo: 300,
  maxTxtUploadKB: 500,
  /* Backend returns 16-bit mono 24 kHz WAV (measured on test output). */
  outputFormat: 'WAV',
  /* Only controls the backend actually receives. The workspace shows
     Speed/Pitch sliders, but generate_tts has no such parameters, so they
     are NOT listed here. */
  controls: ['Language', 'Voice'],
};

/* ---------- Voice cloning ---------- */
export const VOICE_CLONE = {
  /* Languages accepted by clone_generate (live API schema) and offered in
     the registered workspace. */
  languagesRegistered: ['en', 'hi', 'es', 'fr', 'de', 'it', 'pt', 'pl', 'tr', 'ru', 'nl', 'cs', 'ar', 'zh-cn', 'ja', 'hu', 'ko'],
  /* The public demo always sends language "en". */
  languagesDemo: ['en'],
  inputFormats: ['MP3', 'WAV'],
  inputRecordInBrowser: true,
  maxUploadMB: 25,
  maxReferenceSeconds: 120,
  maxCharsRegistered: 500,
  maxCharsDemo: 200,
  outputFormat: 'WAV',
  demoSampleVoices: ['James', 'Aria', 'Rohan'],
};

/* ---------- Voice editor ---------- */
/* Mode descriptions follow the backend implementation in
   ORYN-backend/voice_editor/app/services (enhancer.py,
   advanced_enhancer.py, deepfilter_enhancer.py, pipeline.py). The
   deployed Space source is not in this repo; behaviour was confirmed by
   running each mode on 2026-12-18. */
export const EDITOR_MODES = [
  {
    id: 'basic',
    name: 'Basic',
    demo: true,
    desc: 'Removes low-frequency rumble with an 80 Hz high-pass filter, then applies spectral noise reduction. Suited to recordings with light, steady background noise.',
  },
  {
    id: 'advanced',
    name: 'Advanced',
    demo: true,
    desc: 'Adds 50/60 Hz mains-hum filtering and a stronger noise-reduction setting. Suited to moderate background noise, at a higher risk of affecting speech.',
  },
  {
    id: 'deepfilter',
    name: 'DeepFilter',
    demo: false,
    desc: 'Uses the open-source DeepFilterNet neural noise suppression model. Available in the registered workspace.',
  },
];

export const VOICE_EDITOR = {
  inputFormats: ['MP3', 'WAV'],
  inputRecordInBrowser: true,
  maxUploadMB: 50,
  maxDurationSecondsRegistered: 300,
  /* The public demo validates file size only. */
  maxDurationSecondsDemo: null,
  /* Steps the backend pipeline runs after noise removal, for every mode. */
  pipelineSteps: ['Silence trimming', 'Echo reduction', 'Compression', 'Equalisation', 'De-essing and breath control'],
  /* Optional toggle in the workspace (backend parameter "youtube_polish"). */
  optionalFinalPolish: true,
  /* Backend returns 16-bit mono 44.1 kHz WAV (measured on test output). */
  outputFormat: 'WAV',
};

/* ---------- Caption generator ---------- */
/* Names as shown in the registered workspace UI. ids are the backend
   template ids accepted by the caption Space /generate endpoint. */
export const CAPTION_STYLES = [
  { id: 'capcut', name: 'CapCut', desc: 'Clean white text with a cinematic feel', demo: true },
  { id: 'hormozi', name: 'Hormozi', desc: 'Bold pop text with word emphasis', demo: true },
  { id: 'minimal', name: 'Minimal', desc: 'Small, subtle text overlay', demo: true },
  { id: 'podcast', name: 'Podcast', desc: 'Podcast-style captions', demo: false },
  { id: 'cinematic_multilayer', name: 'Cinematic', desc: 'Layered cinematic captions', demo: false },
  { id: 'glass', name: 'Glass', desc: 'Frosted glass with word highlight', demo: false },
  { id: 'archive', name: 'Reveal', desc: 'Outline text that fills letter by letter', demo: false },
];

export const CAPTIONS = {
  languages: ['Auto-detect', 'English', 'Hindi', 'Hinglish'],
  inputFormats: ['MP4', 'WebM', 'MOV'],
  registered: { maxUploadMB: 200, maxDurationSeconds: 120 },
  demo: { maxUploadMB: 50, maxDurationSeconds: 120 },
  exportFormatsRegistered: ['MP4 (captions burned in)', 'ASS subtitle file'],
  exportFormatsDemo: [],
  styleCount: CAPTION_STYLES.length,
  demoStyleCount: CAPTION_STYLES.filter(s => s.demo).length,
  transcriptionEngine: 'faster-whisper',
  /* Set to true while the hosted caption renderer is failing. Shows an
     honest notice on the public caption page; it does not disable the
     tool. Verified failing on 2026-12-18 (see ADSENSE_REMEDIATION_REPORT.md). */
  renderingNotice: true,
};

/* ---------- Guest (public demo) limits ---------- */
/* Enforced in the browser by src/lib/guestLimiter.js, per day. */
export const GUEST_DAILY_LIMITS = { tts: 3, clone: 2, editor: 3, caption: 2 };

/* ---------- Plans ---------- */
export const PLANS = {
  paidPlansAvailable: false,
  summary: 'ORYN Engine currently offers a free account. Paid plans have not launched.',
};

/* ---------- Tool registry ---------- */
export const TOOLS = [
  { id: 'voice-clone', name: 'Voice Cloning', path: '/voice-clone', status: TOOL_STATUS.AVAILABLE },
  { id: 'text-to-speech', name: 'Text to Speech', path: '/text-to-speech', status: TOOL_STATUS.AVAILABLE },
  { id: 'voice-editor', name: 'Voice Editor', path: '/voice-editor', status: TOOL_STATUS.AVAILABLE },
  { id: 'caption-generator', name: 'Caption Generator', path: '/caption-generation', status: TOOL_STATUS.AVAILABLE },
  { id: 'storyboard', name: 'Storyboard', path: null, status: TOOL_STATUS.PLANNED },
  { id: 'video-editor', name: 'Video Editor', path: null, status: TOOL_STATUS.PLANNED },
];

export const AVAILABLE_TOOL_COUNT = TOOLS.filter(t => t.status === TOOL_STATUS.AVAILABLE).length;

/* ---------- Helpers ---------- */
export const formatSeconds = s => (s >= 60 && s % 60 === 0 ? `${s / 60} minute${s === 60 ? '' : 's'}` : `${s} seconds`);
export const listNames = arr => (arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`);
export const captionStyleNames = (demoOnly = false) => CAPTION_STYLES.filter(s => !demoOnly || s.demo).map(s => s.name);
export const cloneLanguageNames = which => (which === 'demo' ? VOICE_CLONE.languagesDemo : VOICE_CLONE.languagesRegistered).map(c => LANGUAGE_NAMES[c]);

/* Real outputs from the live backend, generated 2026-12-18. Test
   conditions are documented in ADSENSE_REMEDIATION_REPORT.md. */
export const EVIDENCE_SAMPLES = {
  ttsEnglish: { src: '/samples/tts-en-michael.wav', voice: 'Michael', language: 'English', text: 'Welcome to ORYN Engine. This is a short test of English speech generation.' },
  ttsHindi: { src: '/samples/tts-hi-omega.wav', voice: 'Omega', language: 'Hindi', text: 'नमस्ते, यह ओरिन इंजन पर हिंदी वाणी निर्माण का एक छोटा परीक्षण है।' },
  editorSource: { src: '/samples/editor-noisy-source.wav', label: 'Original: ORYN TTS clip with added synthetic pink noise and 50 Hz hum' },
  cloneReference: { src: '/samples/clone-reference-michael.mp3', label: 'Reference: 17-second synthetic recording made with the ORYN "Michael" TTS voice (no real person)' },
  cloneOutput: { src: '/samples/clone-output-from-michael-reference.wav', text: 'This sentence was generated by the ORYN voice cloning demo from a synthetic reference recording.' },
  editorOutputs: [
    { mode: 'Basic', src: '/samples/editor-basic.wav' },
    { mode: 'Advanced', src: '/samples/editor-advanced.wav' },
    { mode: 'DeepFilter', src: '/samples/editor-deepfilter.wav' },
  ],
};
