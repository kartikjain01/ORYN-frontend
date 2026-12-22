import { useState, useRef, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload, Play, Pause, Download, AudioWaveform,
  Sparkles, X, UserPlus, Check, ArrowRight, Waves,
  SlidersHorizontal, Video, Captions,
} from 'lucide-react';
import SEO from '../../components/SEO';
import { postsForTool } from '../../data/blogPosts';
import { softwareApplication, faqPage } from '../../lib/structuredData';
import LandingLayout from './LandingLayout';
import CaptionDemonstration from '../../components/CaptionDemonstration';
import { canUseGuest, recordGuestUse, guestUsageLeft } from '../../lib/guestLimiter';
import { savePendingDownload } from '../../lib/pendingDownload';
import { CAPTIONS, CAPTION_STYLES as ALL_STYLES, TTS, VOICE_CLONE, GUEST_DAILY_LIMITS, captionStyleNames, listNames, formatSeconds, cloneLanguageSummary } from '../../config/productSpecs';

const HF_CAPTION_SPACE = import.meta.env.VITE_HF_CAPTION_SPACE || 'https://kartikjain12345-oryn-caption-engine.hf.space';

const STYLE_COLORS = { hormozi: 'from-red-500 to-rose-600', capcut: 'from-blue-500 to-indigo-600', minimal: 'from-slate-500 to-slate-700' };
const CAPTION_STYLES = ['hormozi', 'capcut', 'minimal'].map(id => {
  const st = ALL_STYLES.find(x => x.id === id);
  return { id, name: st.name, desc: st.desc, color: STYLE_COLORS[id] };
});
const ALL_STYLE_NAMES = captionStyleNames();
const DEMO_STYLE_NAMES = captionStyleNames(true);
const LANGS = listNames(CAPTIONS.languages.slice(1));

const USE_CASES = [
  { title: 'Short-Form Video', desc: `Add styled captions to vertical clips up to ${formatSeconds(CAPTIONS.registered.maxDurationSeconds)} long, so viewers can follow along without sound.`, icon: '📱' },
  { title: 'YouTube Videos', desc: 'Burn captions into short videos, or export an ASS subtitle file to use in your own editor.', icon: '🎬' },
  { title: 'Course Content', desc: 'Caption short lesson clips, then review technical terms in the transcript before publishing.', icon: '📚' },
  { title: 'Podcast Clips', desc: 'Caption short podcast highlights for sharing as video.', icon: '🎙️' },
];

const FEATURES = [
  { title: 'Automatic Transcription', desc: `Speech-to-text using ${CAPTIONS.transcriptionEngine}, with ${LANGS} or auto-detect.` },
  { title: `${CAPTIONS.styleCount} Caption Styles`, desc: `${listNames(ALL_STYLE_NAMES)}. The demo includes ${listNames(DEMO_STYLE_NAMES)}.` },
  { title: 'Transcript Editing', desc: 'In the registered workspace, correct individual words in the transcript and re-render without re-uploading.' },
  { title: 'MP4 & ASS Export', desc: `Registered accounts can download ${listNames(CAPTIONS.exportFormatsRegistered)}.` },
];

const FAQS = [
  { q: 'What video formats and sizes are supported?', a: `${listNames(CAPTIONS.inputFormats)}. Public demonstration: videos up to ${formatSeconds(CAPTIONS.demo.maxDurationSeconds)} and ${CAPTIONS.demo.maxUploadMB} MB. Registered workspace: videos up to ${formatSeconds(CAPTIONS.registered.maxDurationSeconds)} and ${CAPTIONS.registered.maxUploadMB} MB.` },
  { q: 'Is this a subtitle generator or a social media caption writer?', a: 'This is a video subtitle and caption generator. It transcribes speech in your video and burns styled captions directly onto the footage — not a social media post caption tool.' },
  { q: 'Which languages are supported?', a: `${LANGS}. The demo uses auto-detect; in the workspace you can also select the language manually. In our test, auto-detect on a clip mixing an English and a Hindi sentence transcribed only the English sentence, so choose the language manually for mixed-language videos.` },
  { q: 'How accurate are the captions?', a: 'Automatic transcription accuracy depends on audio clarity, background noise, accents, overlapping speech and the supported transcription language. Generated captions should be reviewed before publication.' },
  { q: 'Can I edit the captions after they are generated?', a: 'Transcript editing and re-rendering are available after creating a free account.' },
  { q: 'What export options are available?', a: 'The demo lets you preview your captioned video. Create a free account to download MP4 files and export ASS subtitles.' },
];

const CROSS_LINKS = [
  { name: 'AI Voice Cloning', to: '/voice-clone', desc: `Generate speech from an authorized voice recording. ${cloneLanguageSummary()}`, icon: AudioWaveform, color: 'from-blue-500 to-indigo-600' },
  { name: 'AI Text to Speech', to: '/text-to-speech', desc: `Convert written scripts into spoken audio with ${TTS.voiceCount} AI voices in English and Hindi.`, icon: Waves, color: 'from-amber-500 to-orange-600' },
  { name: 'AI Voice Editor', to: '/voice-editor', desc: 'Reduce background noise in recorded speech and compare the result with the original.', icon: SlidersHorizontal, color: 'from-emerald-500 to-teal-600' },
];

const MAX_FILE_SIZE = CAPTIONS.demo.maxUploadMB * 1024 * 1024;

export default function CaptionGenerationLanding() {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(null);
  const [selectedStyle, setSelectedStyle] = useState(null);
  const selectedLang = 'auto';

  const [isGenerating, setIsGenerating] = useState(false);
  const [generateProgress, setGenerateProgress] = useState(0);
  const [generateStatus, setGenerateStatus] = useState('');
  const [generateComplete, setGenerateComplete] = useState(false);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [toast, setToast] = useState('');
  const [guideStep, setGuideStep] = useState(-1);
  const [guideRect, setGuideRect] = useState(null);
  const [outputVideoUrl, setOutputVideoUrl] = useState(null);

  const fileInputRef = useRef(null);
  const outputRef = useRef(null);
  const outputVideoRef = useRef(null);
  const uploadSectionRef = useRef(null);
  const settingsRef = useRef(null);
  const actionBtnRef = useRef(null);
  const outputPanelRef = useRef(null);
  const demoSectionRef = useRef(null);
  const ctaBtnRef = useRef(null);

  const fileReady = file !== null;
  const canGenerate = fileReady && selectedStyle !== null;
  const currentStep = !fileReady ? 1 : !selectedStyle ? 1 : !generateComplete ? 2 : 3;

  const [waveHeights] = useState(() => Array.from({ length: 60 }, () => Math.random() * 20 + 6));

  const showToast = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); }, []);

  useEffect(() => {
    const seen = localStorage.getItem('oryn-cg-guide-seen');
    if (!seen) {
      setTimeout(() => {
        const el = demoSectionRef.current;
        if (el) window.scrollTo({ top: el.offsetTop - 80, behavior: 'smooth' });
        setTimeout(() => setGuideStep(0), 900);
      }, 1000);
    }
  }, []);

  const GUIDE_STEPS = [
    { ref: uploadSectionRef, title: 'Upload Your Video', desc: 'Drop or browse for a video file — MP4, WebM, or MOV up to 2 minutes.', position: 'bottom' },
    { ref: settingsRef, title: 'Configure Captions', desc: 'Choose from 3 caption styles to match your brand. Language is auto-detected.', position: 'bottom' },
    { ref: actionBtnRef, title: 'Generate Captions', desc: "One click transcribes and burns styled captions onto your video.", position: 'top' },
    { ref: outputPanelRef, title: 'Preview Captions', desc: 'Preview your captioned video. Sign up to download MP4 and ASS subtitle files.', position: 'left' },
    { ref: ctaBtnRef, title: 'Ready for More?', desc: 'Sign up for free to access all 7 styles, edit transcripts, and export ASS subtitles.', position: 'top' },
  ];

  const canAdvanceGuide = guideStep === 0 ? fileReady : guideStep === 2 ? false : true;
  const advanceGuide = () => {
    if (!canAdvanceGuide) return;
    if (guideStep < GUIDE_STEPS.length - 1) setGuideStep(guideStep + 1);
    else { setGuideStep(-1); localStorage.setItem('oryn-cg-guide-seen', '1'); }
  };
  const skipGuide = () => { setGuideStep(-1); localStorage.setItem('oryn-cg-guide-seen', '1'); };

  // Measure & track highlighted element position
  useEffect(() => {
    if (guideStep < 0) { setGuideRect(null); return; }
    const refs = [uploadSectionRef, settingsRef, actionBtnRef, outputPanelRef, ctaBtnRef];
    const el = refs[guideStep]?.current;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: guideStep === refs.length - 1 ? 'center' : 'nearest' });
    const measure = () => {
      const r = el.getBoundingClientRect();
      setGuideRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const timer = setTimeout(measure, 450);
    const onScroll = () => requestAnimationFrame(measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    const onKey = (e) => { if (e.key === 'Escape') { setGuideStep(-1); localStorage.setItem('oryn-cg-guide-seen', '1'); } };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', measure); document.removeEventListener('keydown', onKey); };
  }, [guideStep]);

  // Auto-advance guide when user performs each action
  useEffect(() => {
    if (guideStep === 0 && fileReady) {
      const t = setTimeout(() => setGuideStep(1), 600);
      return () => clearTimeout(t);
    }
  }, [guideStep, fileReady]);
  useEffect(() => {
    if (guideStep === 2 && isGenerating) {
      const t = setTimeout(() => setGuideStep(3), 600);
      return () => clearTimeout(t);
    }
  }, [guideStep, isGenerating]);
  useEffect(() => {
    if (guideStep === 3 && generateComplete) {
      const t = setTimeout(() => setGuideStep(4), 2500);
      return () => clearTimeout(t);
    }
  }, [guideStep, generateComplete]);

  const validateAndSetFile = useCallback((f) => {
    if (f.size > MAX_FILE_SIZE) { showToast(`File too large (${(f.size / 1024 / 1024).toFixed(0)} MB). Max ${CAPTIONS.demo.maxUploadMB} MB.`); return; }
    const url = URL.createObjectURL(f);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => {
      if (isFinite(v.duration) && v.duration > CAPTIONS.demo.maxDurationSeconds) {
        showToast(`Video too long. Max ${formatSeconds(CAPTIONS.demo.maxDurationSeconds)}.`);
        URL.revokeObjectURL(url);
        return;
      }
      setFile(f); setFileName(f.name); setVideoPreviewUrl(url); setGenerateComplete(false); setGenerateProgress(0); setGenerateStatus('');
    };
    v.onerror = () => { setFile(f); setFileName(f.name); setVideoPreviewUrl(url); setGenerateComplete(false); setGenerateProgress(0); setGenerateStatus(''); };
    v.src = url;
  }, [showToast]);

  const handleGenerate = async () => {
    if (isGenerating || !canGenerate) return;
    if (!canUseGuest('caption')) {
      showToast('Daily free limit reached. Create a free account to continue.');
      setShowLoginModal(true);
      return;
    }
    const spaceUrl = HF_CAPTION_SPACE.replace(/\/+$/, '');
    setIsGenerating(true); setGenerateProgress(0); setGenerateStatus('Waking up server...');
    try {
      // Ping the space to wake it up if sleeping
      try { await fetch(`${spaceUrl}/gradio_api/info`, { signal: AbortSignal.timeout(15000) }); } catch {}

      setGenerateProgress(5); setGenerateStatus('Uploading video...');
      const uploadForm = new FormData();
      uploadForm.append('files', file);
      const uploadRes = await fetch(`${spaceUrl}/gradio_api/upload`, { method: 'POST', body: uploadForm });
      if (!uploadRes.ok) throw new Error(`Upload failed: ${uploadRes.status}`);
      const uploadedFiles = await uploadRes.json();

      setGenerateProgress(15); setGenerateStatus('Transcribing audio...');

      const submitRes = await fetch(`${spaceUrl}/gradio_api/call/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: [
            { video: { path: uploadedFiles[0], meta: { _type: 'gradio.FileData' } } },
            selectedStyle,
            selectedLang,
            'bottom',
            0,
            0,
            0,
            '',
            '',
            false,
            '',
            '',
          ],
        }),
      });
      if (!submitRes.ok) {
        const errText = await submitRes.text();
        throw new Error(`Submit failed: ${submitRes.status} — ${errText}`);
      }
      const { event_id } = await submitRes.json();

      setGenerateProgress(25); setGenerateStatus(`Applying ${CAPTION_STYLES.find(s => s.id === selectedStyle)?.name} style...`);

      const resultData = await new Promise((resolve, reject) => {
        let retries = 0;
        let settled = false;
        let es;
        const done = (fn) => { if (!settled) { settled = true; es?.close(); fn(); } };

        const connect = () => {
          es = new EventSource(`${spaceUrl}/gradio_api/call/generate/${event_id}`);
          es.addEventListener('complete', (e) => {
            try { done(() => resolve(JSON.parse(e.data))); }
            catch { done(() => reject(new Error('Invalid response'))); }
          });
          es.addEventListener('error', (e) => {
            let msg = 'Server processing failed';
            try { const d = JSON.parse(e.data); if (typeof d === 'string') msg = d; } catch {}
            done(() => reject(new Error(msg)));
          });
          es.addEventListener('heartbeat', () => setGenerateProgress(p => Math.min(p + 2, 85)));
          es.addEventListener('progress', () => setGenerateProgress(p => Math.min(p + 3, 90)));
          es.onerror = () => {
            es.close();
            if (settled) return;
            if (retries < 3) {
              retries++;
              setGenerateStatus(`Reconnecting (${retries}/3)...`);
              setTimeout(connect, 2000);
            } else {
              done(() => reject(new Error('Connection to caption server lost. The server may be starting up — please try again in a minute.')));
            }
          };
        };
        connect();
      });

      setGenerateProgress(92); setGenerateStatus('Rendering captions...');

      const [videoResult, metadata] = resultData;
      if (metadata?.error) {
        const errMsg = metadata.error === 'no_speech' ? 'No speech was detected in the video.' : (metadata.message || metadata.error);
        throw new Error(errMsg);
      }

      let videoUrl = metadata?.supabase_url || '';
      if (!videoUrl) {
        const rawUrl = videoResult?.video?.url || videoResult?.url || videoResult?.video?.path || videoResult?.path || (typeof videoResult === 'string' ? videoResult : '');
        if (rawUrl.startsWith('http')) videoUrl = rawUrl;
        else if (rawUrl.startsWith('/')) videoUrl = `${spaceUrl}${rawUrl}`;
        else if (rawUrl) videoUrl = `${spaceUrl}/gradio_api/file=${rawUrl}`;
      }
      if (!videoUrl) throw new Error('No output video was returned');

      setOutputVideoUrl(videoUrl);
      setGenerateProgress(100); setGenerateStatus('Captions generated!');
      recordGuestUse('caption');
      setTimeout(() => { setIsGenerating(false); setGenerateComplete(true); }, 300);
    } catch (err) {
      console.error('Caption generation failed:', err);
      setIsGenerating(false); setGenerateProgress(0);
      showToast(err.message || 'Caption generation failed. Please try again.');
    }
  };

  const resetAll = () => { setFile(null); setFileName(''); setVideoPreviewUrl(null); setSelectedStyle(null); setGenerateComplete(false); setGenerateProgress(0); setGenerateStatus(''); setOutputVideoUrl(null); };

  const STEPS = [
    { n: 1, label: 'Upload & style' },
    { n: 2, label: 'Generate captions' },
    { n: 3, label: 'Your video' },
  ];

  return (
    <LandingLayout>
      <SEO
        fullTitle="AI Caption Generator for Videos | ORYN Engine"
        description={`Transcribe speech in short videos and add styled captions. See real transcription examples, the ${CAPTIONS.styleCount} caption styles, demo limits and export formats.`}
        socialDescription="Automatic transcription and timed, styled captions for short videos, with a transcript you can review and correct."
        path="/caption-generation"
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'AI Caption Generator', path: '/caption-generation' }]}
        schema={[
          softwareApplication({
            name: 'ORYN Engine AI Caption Generator',
            path: '/caption-generation',
            description: 'Transcribes speech in short videos and applies a caption style.',
            subCategory: 'Video captioning',
            featureList: [`Input: ${listNames(CAPTIONS.inputFormats)}`, `${CAPTIONS.styleCount} caption styles`, `Languages: ${listNames(CAPTIONS.languages)}`, `Registered export: ${listNames(CAPTIONS.exportFormatsRegistered)}`],
          }),
          faqPage(FAQS),
        ]}
      />

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-lg animate-[fadeIn_0.2s_ease]">
          {toast}
        </div>
      )}

      {/* Hero */}
      <section className="pt-14 pb-6 px-6 bg-slate-50 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-100/60 border border-blue-200/50 text-[12px] font-semibold text-blue-700 mb-5">
            <Sparkles size={12} />
            Try Free — No Login Required
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            AI Caption Generator for Videos
          </h1>
          <p className="mt-4 text-[15px] text-slate-600 leading-relaxed max-w-xl mx-auto">
            ORYN Engine automatically transcribes spoken audio and creates timed captions for supported video formats. Users can select available styles, preview the output and correct transcription errors using supported editing features.
          </p>
          {CAPTIONS.renderingNotice && (
            <p role="status" className="mt-4 mx-auto max-w-xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
              Service notice: the caption video renderer is currently failing, so the demo may not return a captioned video. In our tests the transcription step still works; see the <a href="#caption-demonstration" className="underline underline-offset-2">real caption demonstration</a> below.
            </p>
          )}
        </div>
      </section>

      {/* Interactive Demo */}
      <section ref={demoSectionRef} className="relative py-10 px-4 sm:px-6 overflow-hidden bg-slate-50">
        <div className="max-w-6xl mx-auto relative">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200/50">
              <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" /></span>
              <span className="text-[12px] font-semibold text-blue-700">Live Demo — Try it now</span>
            </div>
          </div>
          <div className="relative rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] overflow-hidden">

            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* ── LEFT: Input Panel ── */}
              <div className="p-6 sm:p-7 bg-white">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
                    <Captions size={16} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[16px] font-bold text-slate-900">Configure Captions</p>
                    <p className="text-[11px] text-slate-500">Upload a video and choose your caption style</p>
                  </div>
                </div>

                {/* Video Upload */}
                <div ref={uploadSectionRef} className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[11px] font-bold">1</span>
                    <span className="text-[12px] font-semibold text-slate-700">Upload video</span>
                  </div>
                  <div onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) validateAndSetFile(f); }} onDragOver={(e) => e.preventDefault()} onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 group ${file ? 'border-blue-200/80 bg-gradient-to-br from-blue-50/50 to-indigo-50/30 p-4' : 'border-slate-200/80 hover:border-blue-300/80 hover:bg-gradient-to-br hover:from-blue-50/40 hover:to-violet-50/20 p-6'}`}>
                    <input type="file" accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime" ref={fileInputRef} onChange={(e) => { const f = e.target.files?.[0]; if (f) validateAndSetFile(f); }} className="hidden" />
                    {file ? (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center shadow-sm"><Video size={18} className="text-blue-600" /></div>
                        <div><p className="text-[13px] font-semibold text-slate-900">{fileName}</p><p className="text-[11px] text-slate-400 mt-0.5">Click to change</p></div>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-100/60 flex items-center justify-center mb-2 group-hover:scale-110 transition-all duration-300"><Upload size={20} className="text-blue-500" /></div>
                        <p className="text-[13px] font-semibold text-slate-700">Drop video here or <span className="text-blue-600">browse</span></p>
                        <p className="text-[11px] text-slate-400 mt-1">MP4, WebM, or MOV — max 2 min, 50 MB</p>
                      </>
                    )}
                  </div>
                  {file && videoPreviewUrl && (
                    <div className="mt-3 rounded-xl overflow-hidden border border-slate-100/60">
                      <video src={videoPreviewUrl} className="w-full max-h-[160px] object-contain bg-black" controls />
                    </div>
                  )}
                </div>

                {/* Caption Style Settings */}
                <div ref={settingsRef} className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[11px] font-bold">2</span>
                    <span className="text-[12px] font-semibold text-slate-700">Caption style</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {CAPTION_STYLES.map((style) => (
                      <button key={style.id} onClick={() => { setSelectedStyle(style.id); setGenerateComplete(false); setGenerateProgress(0); setGenerateStatus(''); }}
                        className={`relative p-3 rounded-xl border-2 text-left transition-all duration-200 cursor-pointer ${selectedStyle === style.id ? 'border-blue-600 bg-gradient-to-b from-blue-50 to-white shadow-[0_4px_16px_rgba(37,99,235,0.25),inset_0_1px_0_rgba(255,255,255,0.8)] -translate-y-0.5' : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 shadow-[0_2px_8px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[0_1px_4px_rgba(0,0,0,0.1)]'}`}>
                        <div className={`w-6 h-6 rounded-lg bg-gradient-to-br ${style.color} flex items-center justify-center mb-1.5 shadow-sm`}>
                          <span className="text-white text-[9px] font-bold">{style.name[0]}</span>
                        </div>
                        <p className="text-[11px] font-bold text-slate-900">{style.name}</p>
                        <p className="text-[9px] text-slate-500 mt-0.5 leading-snug">{style.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <button
                  ref={actionBtnRef}
                  onClick={() => { if (canGenerate && !isGenerating && !generateComplete) handleGenerate(); }}
                  disabled={!canGenerate || isGenerating || generateComplete}
                  className={`w-full py-3.5 rounded-xl text-white text-[14px] font-semibold transition-all duration-200 ${
                    !canGenerate || isGenerating || generateComplete
                      ? 'bg-slate-300 opacity-50 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:shadow-[0_8px_28px_rgba(37,99,235,0.45)] hover:-translate-y-0.5 active:scale-[0.98]'
                  }`}>
                  <span className="flex items-center justify-center gap-2">
                    <Sparkles size={15} />
                    {!fileReady ? 'Upload a video first' : !selectedStyle ? 'Select a style first' : isGenerating ? 'Generating...' : generateComplete ? 'Generated!' : 'Generate Captions'}
                  </span>
                </button>
              </div>

              {/* ── RIGHT: Output Panel (Dark) ── */}
              <div ref={outputPanelRef} className="p-6 sm:p-7 bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 flex flex-col relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />

                <div className="relative flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                    <Captions size={16} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[16px] font-bold text-white">Output</p>
                    <p className="text-[11px] text-blue-200/70">Generated captions preview</p>
                  </div>
                </div>

                {!generateComplete && !isGenerating ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="flex items-center gap-[3px] h-16 mb-6 opacity-25">
                      {waveHeights.map((h, i) => <div key={i} className="rounded-full bg-white" style={{ width: '3px', height: `${h * 1.2}px` }} />)}
                    </div>
                    <p className="text-[15px] font-semibold text-white/60 mb-2">Waiting for input</p>
                    <p className="text-[12px] text-blue-200/50 max-w-[260px]">
                      {!fileReady ? 'Upload a video and choose a style to get started' : !selectedStyle ? 'Pick a caption style to continue' : 'Hit "Generate Captions" to create your video'}
                    </p>

                    <div className="mt-8 w-full max-w-[260px] space-y-2.5">
                      {STEPS.map((step) => (
                        <div key={step.n} className={`flex items-center gap-3 transition-all duration-300 ${currentStep > step.n ? 'opacity-70' : currentStep === step.n ? 'opacity-100' : 'opacity-30'}`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-all duration-300 ${
                            currentStep > step.n ? 'bg-emerald-400/20 text-emerald-300' : currentStep === step.n ? 'bg-white/20 text-white' : 'bg-white/10 text-white/40'
                          }`}>
                            {currentStep > step.n ? <Check size={12} strokeWidth={3} /> : step.n}
                          </div>
                          <span className={`text-[12px] font-medium ${currentStep >= step.n ? 'text-white/80' : 'text-white/30'}`}>{step.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : isGenerating && !generateComplete ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="flex items-center gap-[3px] h-16 mb-6">
                      {waveHeights.map((h, i) => (
                        <div key={i} className="rounded-full bg-white animate-pulse" style={{ width: '3px', height: `${h * 1.2}px`, animationDelay: `${i * 30}ms`, opacity: 0.5 }} />
                      ))}
                    </div>
                    <p className="text-[16px] font-bold text-white mb-1">Generating Captions...</p>
                    <p className="text-[12px] text-blue-200/60 mb-5">{generateStatus}</p>
                    <div className="w-full max-w-[280px]">
                      <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-white rounded-full transition-all duration-700 ease-out"
                          style={{ width: `${generateProgress}%` }} />
                      </div>
                      <p className="text-[12px] text-white font-semibold mt-2 tabular-nums">{generateProgress}%</p>
                    </div>
                  </div>
                ) : (
                  <div ref={outputRef} className="relative flex-1 flex flex-col animate-[slideUp_0.4s_ease-out]">
                    <div className="bg-white/10 rounded-xl px-4 py-5 border border-white/10 backdrop-blur-sm mb-4 flex-1 flex flex-col max-h-[280px]">
                      {outputVideoUrl ? (
                        <video
                          ref={outputVideoRef}
                          src={outputVideoUrl}
                          controls
                          className="rounded-lg w-full h-full object-contain bg-black"
                        />
                      ) : (
                        <div className="bg-slate-900/60 rounded-lg p-4 flex-1 flex items-center justify-center">
                          <div className="text-center">
                            <Play size={28} className="text-white/40 mx-auto mb-2" />
                            <p className="text-[11px] text-white/40">Video will appear here</p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4 px-1 mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-blue-200/50">Style:</span>
                          <span className="text-[11px] font-semibold text-white/80">{CAPTION_STYLES.find(s => s.id === selectedStyle)?.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-blue-200/50">Language:</span>
                          <span className="text-[11px] font-semibold text-white/80">Auto Detect</span>
                        </div>
                        <div className="flex items-center gap-2 ml-auto">
                          <span className="text-[11px] text-blue-200/50">Free uses left:</span>
                          <span className="text-[11px] font-semibold text-emerald-300">{guestUsageLeft('caption')}</span>
                        </div>
                      </div>

                    <div className="mt-auto space-y-2.5">
                      <button onClick={() => { savePendingDownload(outputVideoUrl, 'caption', { title: fileName || 'Caption Output', style: selectedStyle }); setShowLoginModal(true); }} className="w-full py-3 rounded-xl bg-white text-blue-700 text-[13px] font-bold shadow-[0_4px_20px_rgba(255,255,255,0.2)] hover:shadow-[0_8px_32px_rgba(255,255,255,0.3)] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
                        <span className="flex items-center justify-center gap-2"><Download size={14} />Download MP4</span>
                      </button>
                      <button onClick={resetAll} className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-white/50 hover:text-white hover:bg-white/10 transition-all duration-200">Try with another video</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Ready for the Full Experience?</h2>
          <p className="text-[15px] text-slate-600 mb-8">Sign up to edit transcripts, re-render captions, rotate videos, and manage your projects.</p>
          <Link ref={ctaBtnRef} to="/register" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:-translate-y-0.5 transition-all duration-200">
            Get Started Free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">How AI Caption Generation Works</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">The audio track of your video is transcribed with {CAPTIONS.transcriptionEngine}, an open-source speech recognition engine, producing word-level timings. Those timings are turned into an ASS subtitle file using the caption style you choose, and FFmpeg burns the captions into a new MP4. In the registered workspace you can edit the transcript and render again without re-uploading.</p>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Caption accuracy</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">Automatic transcription accuracy depends on audio clarity, background noise, accents, overlapping speech and the supported transcription language. Generated captions should be reviewed before publication. In our own test on 18 December 2026, a clip containing one English sentence followed by one Hindi sentence was transcribed in auto-detect mode: the English sentence was transcribed correctly (with &ldquo;ORYN&rdquo; spelled &ldquo;Orin&rdquo;), but the Hindi sentence was missing from the output. For mixed-language videos, select the language manually and check the transcript.</p>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Caption styles</h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 mb-8">
            <table className="w-full text-left text-[13.5px] text-slate-600">
              <thead className="bg-slate-50 text-slate-800"><tr><th className="p-3 font-semibold">Style</th><th className="p-3 font-semibold">Look</th><th className="p-3 font-semibold">Available in</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {ALL_STYLES.map(st => (
                  <tr key={st.id}><td className="p-3 font-medium text-slate-800">{st.name}</td><td className="p-3">{st.desc}</td><td className="p-3">{st.demo ? 'Demo and workspace' : 'Workspace only'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 id="caption-demonstration" className="text-xl font-bold text-slate-900 mb-4 scroll-mt-28">Caption demonstration</h2>
          <div className="mb-8"><CaptionDemonstration /></div>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Limits and supported output formats</h2>
          <ul className="list-disc pl-5 space-y-2 text-[14.5px] text-slate-600 leading-[1.8]">
            <li>Input formats: {listNames(CAPTIONS.inputFormats)}.</li>
            <li>Public demonstration: videos up to {formatSeconds(CAPTIONS.demo.maxDurationSeconds)} and {CAPTIONS.demo.maxUploadMB} MB, {CAPTIONS.demoStyleCount} styles, auto-detect language, {GUEST_DAILY_LIMITS.caption} videos per day in this browser, preview only.</li>
            <li>Registered workspace: videos up to {formatSeconds(CAPTIONS.registered.maxDurationSeconds)} and {CAPTIONS.registered.maxUploadMB} MB, all {CAPTIONS.styleCount} styles, manual language selection, font, colour, position and word-count options, and transcript editing.</li>
            <li>Downloads (registered): {listNames(CAPTIONS.exportFormatsRegistered)}.</li>
          </ul>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-6 bg-gradient-to-br from-slate-50 to-blue-50/40">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {FEATURES.map(f => (
              <div key={f.title} className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-200/60 transition-all duration-200">
                <h3 className="text-[15px] font-bold text-slate-900">{f.title}</h3>
                <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Use Cases for AI Captions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {USE_CASES.map(uc => (
              <div key={uc.title} className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-200/60 transition-all duration-200">
                <span className="text-2xl mb-3 block">{uc.icon}</span>
                <h3 className="text-[15px] font-bold text-slate-900">{uc.title}</h3>
                <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">{uc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Explore More Tools */}
      <section className="py-16 px-6 bg-gradient-to-br from-slate-50 to-blue-50/30">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-3">Explore More AI Tools</h2>
          <p className="text-[15px] text-slate-500 text-center mb-10">Other tools available in the ORYN Engine workspace.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {CROSS_LINKS.map(s => (
              <Link key={s.to} to={s.to} className="group relative p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-lg hover:border-blue-200 hover:-translate-y-0.5 transition-all duration-200">
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform duration-200`}>
                  <s.icon size={20} className="text-white" />
                </div>
                <h3 className="text-[15px] font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{s.name}</h3>
                <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">{s.desc}</p>
                <span className="inline-flex items-center gap-1 mt-3 text-[12px] font-semibold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  Learn more <ArrowRight size={12} />
                </span>
              </Link>
            ))}
          </div>
          <h3 className="text-[15px] font-bold text-slate-900 text-center mt-12 mb-4">Caption guides</h3>
          <ul className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3">
            {postsForTool('caption-generation').map(p => (
              <li key={p.slug}>
                <Link to={`/blog/${p.slug}`} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200/80 text-[13px] font-semibold text-slate-700 shadow-sm hover:border-blue-200 hover:text-blue-600 transition-all duration-200">
                  {p.title} <ArrowRight size={12} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map(faq => (
              <details key={faq.q} className="group rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow duration-200">
                <summary className="cursor-pointer px-6 py-4 text-[15px] font-semibold text-slate-900 list-none flex items-center justify-between gap-4">
                  {faq.q}
                  <svg className="ml-3 w-5 h-5 text-slate-400 group-open:text-blue-600 group-open:rotate-180 transition-transform duration-200 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </summary>
                <p className="px-6 pb-5 text-[13px] text-slate-600 leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Guided Tour Overlay ── */}
      {guideStep >= 0 && guideRect && (
        <div className="fixed inset-0 z-[70] pointer-events-none">
          <div
            className="absolute rounded-2xl transition-all duration-500 ease-out"
            style={{
              top: guideRect.top - 8,
              left: guideRect.left - 8,
              width: guideRect.width + 16,
              height: guideRect.height + 16,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.55), 0 0 24px rgba(59,130,246,0.25)',
              border: '2px solid rgba(96,165,250,0.6)',
            }}
          />
          <div
            className="absolute pointer-events-auto bg-white rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.2)] p-5 w-[280px] animate-[guideIn_0.3s_ease-out]"
            key={guideStep}
            style={(() => {
              const gap = 20;
              const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
              const pos = isMobile ? 'bottom' : (GUIDE_STEPS[guideStep]?.position || 'bottom');
              const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
              switch (pos) {
                case 'top': return { top: guideRect.top - gap, left: Math.max(150, Math.min(guideRect.left + guideRect.width / 2, vw - 150)), transform: 'translate(-50%, -100%)' };
                case 'left': return { top: Math.max(20, guideRect.top + guideRect.height / 2), left: guideRect.left - gap, transform: 'translate(-100%, -50%)' };
                case 'right': return { top: guideRect.top + guideRect.height / 2, left: guideRect.left + guideRect.width + gap, transform: 'translateY(-50%)' };
                default: return { top: guideRect.top + guideRect.height + gap, left: Math.max(150, Math.min(guideRect.left + guideRect.width / 2, vw - 150)), transform: 'translateX(-50%)' };
              }
            })()}
          >
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-[11px] font-bold shadow-sm">{guideStep + 1}</span>
              <h3 className="text-[14px] font-bold text-slate-900">{GUIDE_STEPS[guideStep]?.title}</h3>
            </div>
            <p className="text-[12px] text-slate-500 leading-relaxed mb-4">{GUIDE_STEPS[guideStep]?.desc}</p>
            <div className="flex items-center justify-between">
              <button onClick={skipGuide} className="text-[12px] text-slate-400 hover:text-slate-600 font-medium transition-colors">Skip</button>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {GUIDE_STEPS.map((_, i) => (
                    <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === guideStep ? 'bg-blue-500 w-4' : i < guideStep ? 'bg-blue-300 w-1.5' : 'bg-slate-200 w-1.5'}`} />
                  ))}
                </div>
                {guideStep === 2 ? (
                  <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-400 text-[12px] font-semibold">Click the button below ↓</span>
                ) : (
                  <button onClick={advanceGuide} className={`px-4 py-2 rounded-xl text-[12px] font-semibold transition-all duration-200 ${canAdvanceGuide ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-[0_2px_8px_rgba(37,99,235,0.3)] hover:shadow-[0_4px_12px_rgba(37,99,235,0.4)] hover:-translate-y-0.5' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
                    {guideStep === 0 ? 'Upload a video first' : guideStep < GUIDE_STEPS.length - 1 ? 'Next' : 'Got it!'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowLoginModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-white rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.15)] p-6 sm:p-8 animate-[slideUp_0.3s_ease-out]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">Sign Up to Download</h2>
              <button onClick={() => setShowLoginModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"><X size={18} /></button>
            </div>
            <p className="text-[13px] text-slate-500 mb-5">Create a free account to download your captioned video and unlock the full caption studio.</p>
            <div className="space-y-2.5 mb-6">
              {['Download captioned videos', 'Edit transcripts and re-render', `All ${CAPTIONS.styleCount} caption styles`, 'Export MP4 & ASS files'].map((b) => (
                <div key={b} className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <svg className="w-3 h-3 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <span className="text-[13px] text-slate-600">{b}</span>
                </div>
              ))}
            </div>
            <Link to="/register" className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[14px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:-translate-y-0.5 transition-all duration-200">
              <UserPlus size={16} /> Create Free Account
            </Link>
            <p className="text-[11px] text-slate-400 text-center mt-3">Already have an account? <Link to="/register" className="text-blue-600 font-medium hover:underline">Sign in</Link></p>
          </div>
        </div>
      )}
    </LandingLayout>
  );
}
