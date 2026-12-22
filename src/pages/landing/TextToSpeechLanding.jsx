import { useState, useRef, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Play, Pause, Download, AudioWaveform,
  Sparkles, X, UserPlus, Check, ArrowRight, Waves,
  SlidersHorizontal, Captions,
} from 'lucide-react';
import SEO from '../../components/SEO';
import { postsForTool } from '../../data/blogPosts';
import { softwareApplication, faqPage } from '../../lib/structuredData';
import LandingLayout from './LandingLayout';
import { gradioCall, gradioFileUrl } from '../../lib/api';
import { canUseGuest, recordGuestUse, guestUsageLeft } from '../../lib/guestLimiter';
import { savePendingDownload } from '../../lib/pendingDownload';
import { TTS, TTS_VOICES, TTS_DEMO_VOICE_IDS, VOICE_CLONE, GUEST_DAILY_LIMITS, EVIDENCE_SAMPLES, LANGUAGE_NAMES, listNames, cloneLanguageSummary } from '../../config/productSpecs';

const HF_SPACE = import.meta.env.VITE_HF_ORYN_SPACE || 'https://kartikjain12345-oryn-voice-gen.hf.space';

/* Preview clips are real outputs of each voice from the ORYN backend. */
const VOICE_COLORS = ['from-blue-500 to-indigo-600', 'from-rose-400 to-pink-600', 'from-amber-500 to-orange-600', 'from-cyan-500 to-blue-600'];
const VOICES = TTS_DEMO_VOICE_IDS.map((id, i) => {
  const v = TTS_VOICES.find(x => x.id === id);
  return { id, name: v.name, lang: v.language, tag: `${v.gender} · ${LANGUAGE_NAMES[v.language]}`, color: VOICE_COLORS[i], audio: `/audio/preview-${id}.mp3` };
});

const SAMPLE_TEXT = 'Welcome to ORYN Engine. This sample shows what the selected AI voice sounds like. Edit this text to hear your own script.';
const MAX_TEXT = TTS.maxCharsDemo;

const USE_CASES = [
  { title: 'Video Narration', desc: 'Generate voiceovers for YouTube videos, tutorials, and social media content without a recording session.', icon: '🎬' },
  { title: 'Podcast Intros', desc: 'Create a consistent intro and outro for podcast episodes, and regenerate them when the script changes.', icon: '🎙️' },
  { title: 'E-Learning', desc: 'Draft narration for lessons and presentations, then review pronunciation of technical terms before publishing.', icon: '📚' },
  { title: 'Accessibility', desc: 'Convert written content to audio for visually impaired audiences or on-the-go listening.', icon: '♿' },
];

const AVAILABLE_VOICES = TTS.languages.reduce((acc, code) => {
  acc[LANGUAGE_NAMES[code]] = TTS_VOICES.filter(v => v.language === code).map(v => v.name);
  return acc;
}, {});
const DEMO_VOICE_NAMES = VOICES.map(v => v.name);

const FAQS = [
  { q: 'What languages does the text-to-speech tool support?', a: `English and Hindi. Choose a voice for the language of your script; pronunciation quality may vary depending on the selected voice and language.` },
  { q: 'What is the maximum text length?', a: `The free demo supports up to ${TTS.maxCharsDemo} characters per generation. The registered workspace supports up to ${TTS.maxCharsRegistered.toLocaleString()} characters and .txt file upload.` },
  { q: 'Can I download the generated audio?', a: `The demo lets you preview generated speech. Create a free account to download your audio as a ${TTS.outputFormat} file.` },
  { q: 'How many voices are available?', a: `The demo includes ${TTS.demoVoiceCount} voices (${listNames(DEMO_VOICE_NAMES)}). A free account gives access to all ${TTS.voiceCount}: ${TTS.englishVoiceCount} English and ${TTS.hindiVoiceCount} Hindi.` },
  { q: 'Is there a cost to use the tool?', a: `No. The demo is free without an account (${GUEST_DAILY_LIMITS.tts} generations per day in one browser), and the registered workspace is free. Paid plans have not launched.` },
];

const CROSS_LINKS = [
  { name: 'AI Voice Cloning', to: '/voice-clone', desc: `Generate speech from an authorized voice recording. ${cloneLanguageSummary()}`, icon: AudioWaveform, color: 'from-blue-500 to-indigo-600' },
  { name: 'AI Voice Editor', to: '/voice-editor', desc: 'Reduce background noise in recorded speech and compare the result with the original.', icon: SlidersHorizontal, color: 'from-emerald-500 to-teal-600' },
  { name: 'AI Caption Generator', to: '/caption-generation', desc: 'Transcribe speech in a video and apply a caption style.', icon: Captions, color: 'from-violet-500 to-purple-600' },
];

export default function TextToSpeechLanding() {
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [text, setText] = useState(SAMPLE_TEXT);
  const [speed, setSpeed] = useState(1.0);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generateProgress, setGenerateProgress] = useState(0);
  const [generateStatus, setGenerateStatus] = useState('');
  const [generateComplete, setGenerateComplete] = useState(false);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [toast, setToast] = useState('');
  const [guideStep, setGuideStep] = useState(-1);
  const [guideRect, setGuideRect] = useState(null);
  const [previewingVoice, setPreviewingVoice] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [generationError, setGenerationError] = useState('');

  const outputRef = useRef(null);
  const previewAudioRef = useRef(null);
  const playbackAudioRef = useRef(null);
  const voiceGridRef = useRef(null);
  const textAreaRef = useRef(null);
  const actionBtnRef = useRef(null);
  const outputPanelRef = useRef(null);
  const demoSectionRef = useRef(null);
  const ctaBtnRef = useRef(null);

  const voiceReady = selectedVoice !== null;
  const canGenerate = voiceReady && text.trim().length > 0;
  const currentStep = !voiceReady ? 1 : !generateComplete ? 2 : 3;

  const [waveHeights] = useState(() => Array.from({ length: 60 }, () => Math.random() * 20 + 6));

  const showToast = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); }, []);

  const togglePreview = (voice) => {
    if (previewingVoice === voice.id) {
      previewAudioRef.current?.pause();
      setPreviewingVoice(null);
      return;
    }
    if (previewAudioRef.current) { previewAudioRef.current.pause(); }
    const audio = new Audio(voice.audio);
    audio.onended = () => setPreviewingVoice(null);
    audio.play();
    previewAudioRef.current = audio;
    setPreviewingVoice(voice.id);
  };

  useEffect(() => { if (generateComplete && outputRef.current) setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200); }, [generateComplete]);

  // Guide init
  useEffect(() => {
    const seen = localStorage.getItem('oryn-tts-guide-seen');
    if (!seen) {
      setTimeout(() => {
        const el = demoSectionRef.current;
        if (el) window.scrollTo({ top: el.offsetTop - 80, behavior: 'smooth' });
        setTimeout(() => setGuideStep(0), 900);
      }, 1000);
    }
  }, []);

  const GUIDE_STEPS = [
    { ref: voiceGridRef, title: 'Choose a Voice', desc: 'Pick from 4 AI voices across English and Hindi to find the right tone.', position: 'bottom' },
    { ref: textAreaRef, title: 'Your Text is Ready', desc: "We've pre-filled a sample script. Feel free to edit it or paste your own.", position: 'bottom' },
    { ref: actionBtnRef, title: 'Generate Speech', desc: "Hit this button and your text will be converted to speech instantly.", position: 'top' },
    { ref: outputPanelRef, title: 'Get Your Audio', desc: 'Preview the result here, then download. Sign up to save projects.', position: 'left' },
    { ref: ctaBtnRef, title: 'Ready for More?', desc: `Sign up for free to access all ${TTS.voiceCount} voices, save projects, and download ${TTS.outputFormat} audio.`, position: 'top' },
  ];

  const canAdvanceGuide = guideStep === 0 ? voiceReady : guideStep === 2 ? false : true;
  const advanceGuide = () => {
    if (!canAdvanceGuide) return;
    if (guideStep < GUIDE_STEPS.length - 1) setGuideStep(guideStep + 1);
    else { setGuideStep(-1); localStorage.setItem('oryn-tts-guide-seen', '1'); }
  };
  const skipGuide = () => { setGuideStep(-1); localStorage.setItem('oryn-tts-guide-seen', '1'); };

  // Measure & track highlighted element
  useEffect(() => {
    if (guideStep < 0) { setGuideRect(null); return; }
    const refs = [voiceGridRef, textAreaRef, actionBtnRef, outputPanelRef, ctaBtnRef];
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
    const onKey = (e) => { if (e.key === 'Escape') { setGuideStep(-1); localStorage.setItem('oryn-tts-guide-seen', '1'); } };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', measure); document.removeEventListener('keydown', onKey); };
  }, [guideStep]);

  // Auto-advance
  useEffect(() => {
    if (guideStep === 0 && voiceReady) {
      const t = setTimeout(() => setGuideStep(1), 600);
      return () => clearTimeout(t);
    }
  }, [guideStep, voiceReady]);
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

  const handleGenerate = async () => {
    if (isGenerating || !canGenerate) return;
    if (!canUseGuest('tts')) {
      showToast(`Daily free limit reached (${guestUsageLeft('tts')} left). Sign up for a free account to continue.`);
      setShowLoginModal(true);
      return;
    }
    setIsGenerating(true); setGenerateProgress(0); setGenerateStatus('Preparing text...'); setGenerationError('');
    try {
      setGenerateProgress(15);
      setGenerateStatus('Connecting to AI engine...');
      await new Promise(r => setTimeout(r, 300));
      setGenerateProgress(30);
      setGenerateStatus('Synthesizing voice...');

      const resultData = await gradioCall(HF_SPACE, 'generate_tts', [
        text.replace(/\n/g, ' '), selectedVoice, 'guest', VOICES.find(v => v.id === selectedVoice)?.lang || 'en',
      ]);

      setGenerateProgress(85);
      setGenerateStatus('Processing audio...');

      const [audioFileData, jsonStr] = resultData;
      const info = JSON.parse(jsonStr);
      if (!info.success) throw new Error(info.error || 'Generation failed');

      const finalUrl = info.audio_url || gradioFileUrl(HF_SPACE, audioFileData);
      if (!finalUrl) throw new Error('No audio URL in response');

      setAudioUrl(finalUrl);
      setGenerateProgress(100);
      setGenerateStatus('Audio generated!');
      recordGuestUse('tts');
      setTimeout(() => { setIsGenerating(false); setGenerateComplete(true); }, 300);
    } catch (err) {
      console.error('Generation failed:', err);
      setIsGenerating(false); setGenerateProgress(0);
      setGenerationError(err.message || 'Generation failed. Please try again.');
      showToast(err.message || 'Generation failed. Please try again.');
    }
  };

  const togglePlayback = () => {
    const audio = playbackAudioRef.current;
    if (!audio || !audioUrl) return;
    if (isPlaying) { audio.pause(); }
    else { audio.play().catch(() => {}); }
  };

  const resetAll = () => { setSelectedVoice(null); setText(SAMPLE_TEXT); setSpeed(1.0); setGenerateComplete(false); setGenerateProgress(0); setGenerateStatus(''); setAudioUrl(null); setIsPlaying(false); setAudioDuration(0); setAudioCurrentTime(0); setGenerationError(''); };

  const STEPS = [
    { n: 1, label: 'Choose voice & text' },
    { n: 2, label: 'Generate speech' },
    { n: 3, label: 'Your audio' },
  ];

  return (
    <LandingLayout>
      <SEO
        fullTitle="Free AI Text to Speech in English & Hindi | ORYN Engine"
        description={`Convert written scripts into English or Hindi speech. Try ${TTS.demoVoiceCount} AI voices free, learn how to choose a voice, prepare a script and understand generation limits.`}
        socialDescription="Convert written scripts into spoken audio for narration, lessons and presentations using supported AI voices."
        path="/text-to-speech"
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'AI Text to Speech', path: '/text-to-speech' }]}
        schema={[
          softwareApplication({
            name: 'ORYN Engine AI Text to Speech',
            path: '/text-to-speech',
            description: 'Converts written scripts into English or Hindi speech with AI voices.',
            subCategory: 'Text to speech',
            inLanguage: ['en', 'hi'],
            featureList: [`${TTS.voiceCount} voices (${TTS.englishVoiceCount} English, ${TTS.hindiVoiceCount} Hindi)`, `Up to ${TTS.maxCharsRegistered.toLocaleString('en-US')} characters per generation in the registered workspace`, `${TTS.outputFormat} output`],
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
            AI Text to Speech Generator
          </h1>
          <p className="mt-4 text-[15px] text-slate-600 leading-relaxed max-w-xl mx-auto">
            Convert written scripts into spoken audio using supported AI voices. Try {TTS.demoVoiceCount} English and Hindi voices here without an account; preview the result and adjust your script when necessary.
          </p>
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
          <div className="flex justify-center mb-4">
            <div className="inline-flex items-center rounded-full bg-white border border-slate-200/60 p-1 shadow-[0_2px_12px_rgba(0,0,0,0.1)]">
              <span className="px-5 py-2 rounded-full text-[13px] font-semibold bg-blue-600 text-white shadow-sm">
                Text to Speech
              </span>
              <Link to="/speech-to-text" className="px-5 py-2 rounded-full text-[13px] font-medium text-slate-500 hover:text-slate-700 transition-colors cursor-pointer">
                Speech to Text
              </Link>
            </div>
          </div>
          <div className="relative rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* LEFT: Input Panel */}
              <div className="p-6 sm:p-7 bg-white">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
                    <Waves size={16} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[16px] font-bold text-slate-900">Configure Voice</p>
                    <p className="text-[11px] text-slate-500">Select a voice and enter your text</p>
                  </div>
                </div>

                {/* Voice Selection */}
                <div ref={voiceGridRef} className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[11px] font-bold">1</span>
                    <span className="text-[12px] font-semibold text-slate-700">Choose a voice</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {VOICES.map((voice) => (
                      <button key={voice.id} onClick={() => { setSelectedVoice(voice.id); setGenerateComplete(false); setGenerateProgress(0); setGenerateStatus(''); }}
                        className={`relative p-4 rounded-xl border-2 text-left transition-all duration-200 cursor-pointer ${selectedVoice === voice.id ? 'border-blue-600 bg-gradient-to-b from-blue-50 to-white shadow-[0_4px_16px_rgba(37,99,235,0.25),inset_0_1px_0_rgba(255,255,255,0.8)] -translate-y-0.5' : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 shadow-[0_2px_8px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[0_1px_4px_rgba(0,0,0,0.1)]'}`}>
                        <div onClick={(e) => { e.stopPropagation(); togglePreview(voice); }}
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-100 hover:bg-blue-100 flex items-center justify-center transition-colors z-10 cursor-pointer">
                          {previewingVoice === voice.id ? <Pause size={13} className="text-blue-600" /> : <Play size={13} className="text-slate-500" />}
                        </div>
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${voice.color} flex items-center justify-center mb-2 shadow-sm`}>
                          <span className="text-white text-[12px] font-bold">{voice.name[0]}</span>
                        </div>
                        <p className="text-[13px] font-bold text-slate-900">{voice.name}</p>
                        <span className="text-[10px] font-medium text-slate-400">{voice.tag}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text Input */}
                <div ref={textAreaRef} className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[11px] font-bold">2</span>
                      <span className="text-[12px] font-semibold text-slate-700">Enter your text</span>
                    </div>
                    {text && <span className="text-[10px] text-slate-400 font-medium tabular-nums">{text.length}/{MAX_TEXT}</span>}
                  </div>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_TEXT} placeholder="Type or paste the text you want spoken..."
                    className="w-full min-h-[90px] bg-slate-50/80 border border-slate-200/60 rounded-xl p-3.5 text-[13px] text-slate-800 placeholder-slate-400 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100/50 resize-none transition-all duration-200" />
                </div>

                {/* Action Button */}
                <button
                  ref={actionBtnRef}
                  onClick={() => { if (canGenerate && !generateComplete) handleGenerate(); }}
                  disabled={!canGenerate || isGenerating || generateComplete}
                  className={`w-full py-3.5 rounded-xl text-white text-[14px] font-semibold transition-all duration-200 ${
                    !canGenerate || isGenerating || generateComplete
                      ? 'bg-slate-300 opacity-50 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:shadow-[0_8px_28px_rgba(37,99,235,0.45)] hover:-translate-y-0.5 active:scale-[0.98]'
                  }`}>
                  <span className="flex items-center justify-center gap-2">
                    <Sparkles size={15} />
                    {!voiceReady ? 'Select a voice first' : isGenerating ? 'Generating...' : generateComplete ? 'Generated!' : 'Generate Speech'}
                  </span>
                </button>
              </div>

              {/* RIGHT: Output Panel (Dark) */}
              <div ref={outputPanelRef} className="p-6 sm:p-7 bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 flex flex-col relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />

                <div className="relative flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                    <AudioWaveform size={16} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[16px] font-bold text-white">Output</p>
                    <p className="text-[11px] text-blue-200/70">Generated audio preview</p>
                  </div>
                </div>

                {!generateComplete && !isGenerating ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="flex items-center gap-[3px] h-16 mb-6 opacity-25">
                      {waveHeights.map((h, i) => <div key={i} className="rounded-full bg-white" style={{ width: '3px', height: `${h * 1.2}px` }} />)}
                    </div>
                    <p className="text-[15px] font-semibold text-white/60 mb-2">Waiting for input</p>
                    <p className="text-[12px] text-blue-200/50 max-w-[260px]">
                      {!voiceReady ? 'Pick a voice and enter text to get started' : 'Hit "Generate Speech" to create your audio'}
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
                    <p className="text-[16px] font-bold text-white mb-1">Generating Speech...</p>
                    <p className="text-[12px] text-blue-200/60 mb-5">{generateStatus}</p>
                    <div className="w-full max-w-[280px]">
                      <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-white rounded-full transition-all duration-700 ease-out" style={{ width: `${generateProgress}%` }} />
                      </div>
                      <p className="text-[12px] text-white font-semibold mt-2 tabular-nums">{generateProgress}%</p>
                    </div>
                  </div>
                ) : (
                  <div ref={outputRef} className="relative flex-1 flex flex-col animate-[slideUp_0.4s_ease-out]">
                    <audio
                      ref={playbackAudioRef}
                      src={audioUrl}
                      onLoadedMetadata={(e) => setAudioDuration(e.target.duration)}
                      onTimeUpdate={(e) => setAudioCurrentTime(e.target.currentTime)}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onEnded={() => setIsPlaying(false)}
                    />
                    <div className="bg-white/10 rounded-xl px-4 py-5 border border-white/10 backdrop-blur-sm mb-5">
                      <div className="flex items-center gap-3">
                        <button onClick={togglePlayback} className="w-12 h-12 flex items-center justify-center rounded-full bg-white text-blue-600 shadow-[0_4px_20px_rgba(255,255,255,0.25)] shrink-0 hover:scale-105 active:scale-95 transition-transform">
                          {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-[2px] h-10 overflow-hidden">
                            {waveHeights.map((h, i) => {
                              const progress = audioDuration > 0 ? audioCurrentTime / audioDuration : 0;
                              const barProgress = i / waveHeights.length;
                              return <div key={i} className={`rounded-full transition-colors duration-150 ${barProgress <= progress ? 'bg-white' : 'bg-white/30'}`} style={{ width: '3px', height: `${h * 1.3}px` }} />;
                            })}
                          </div>
                        </div>
                        <span className="text-[12px] text-white/60 font-medium tabular-nums shrink-0">
                          {Math.floor(audioCurrentTime / 60)}:{String(Math.floor(audioCurrentTime % 60)).padStart(2, '0')} / {Math.floor(audioDuration / 60)}:{String(Math.floor(audioDuration % 60)).padStart(2, '0')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 mb-5 px-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-blue-200/50">Voice:</span>
                        <span className="text-[11px] font-semibold text-white/80">{VOICES.find(v => v.id === selectedVoice)?.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-blue-200/50">Format:</span>
                        <span className="text-[11px] font-semibold text-white/80">WAV</span>
                      </div>
                      <div className="flex items-center gap-2 ml-auto">
                        <span className="text-[11px] text-blue-200/50">Free uses left:</span>
                        <span className="text-[11px] font-semibold text-emerald-300">{guestUsageLeft('tts')}</span>
                      </div>
                    </div>

                    <div className="mt-auto space-y-2.5">
                      <button onClick={() => { savePendingDownload(audioUrl, 'tts', { title: text?.slice(0, 60) || 'TTS Output', voice: selectedVoice }); setShowLoginModal(true); }} className="w-full py-3.5 rounded-xl bg-white text-blue-700 text-[14px] font-bold shadow-[0_4px_20px_rgba(255,255,255,0.2)] hover:shadow-[0_8px_32px_rgba(255,255,255,0.3)] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
                        <span className="flex items-center justify-center gap-2"><Download size={16} />Download Audio</span>
                      </button>
                      <button onClick={resetAll} className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-white/50 hover:text-white hover:bg-white/10 transition-all duration-200">Try with another voice</button>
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
          <p className="text-[15px] text-slate-600 mb-8">Sign up to access all {TTS.voiceCount} voices, save projects, and download your generated audio.</p>
          <Link ref={ctaBtnRef} to="/register" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:-translate-y-0.5 transition-all duration-200">
            Get Started Free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">How AI Text to Speech Works</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">You choose a language and voice, enter a script, and ORYN Engine sends it to its speech synthesis server. The server returns a {TTS.outputFormat} audio file that you can preview in the browser. Generate audio using supported AI speech synthesis models, then generate narration that can be reviewed and edited for your project.</p>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 mb-10">
            <h3 className="text-[15px] font-semibold text-slate-800 mb-1">Real output examples</h3>
            <p className="text-[12.5px] text-slate-500 mb-4">Generated with the ORYN backend on 18 December 2026. End-to-end time, including the server queue, was about 18 seconds for the English clip and 13 seconds for the Hindi clip.</p>
            {[EVIDENCE_SAMPLES.ttsEnglish, EVIDENCE_SAMPLES.ttsHindi].map(sm => (
              <div key={sm.src} className="mb-4 last:mb-0">
                <p className="text-[12.5px] font-medium text-slate-700 mb-1">{sm.language} · {sm.voice}: &ldquo;{sm.text}&rdquo;</p>
                <audio controls preload="none" src={sm.src} className="w-full" />
              </div>
            ))}
          </div>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Choosing a voice</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">Select a supported voice based on the language and intended purpose of your recording. Preview the generated audio to determine whether the pronunciation, tone and pacing are suitable. English voices are designed for English scripts and Hindi voices for Hindi scripts; pronunciation quality may vary depending on the selected voice and language.</p>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Preparing your script</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">Use clear punctuation and divide long passages into manageable sections. Review unusual names, abbreviations and technical terms, as these may require pronunciation adjustments. Line breaks are treated as spaces, so use full stops and commas to create pauses.</p>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Generation limitations</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-10">Speech synthesis may not accurately reproduce every accent, emotional expression or pronunciation. Processing time depends on the text length, model and service availability. Preview generated speech and adjust your script when necessary.</p>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Supported languages and limits</h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
            <table className="w-full text-left text-[13.5px] text-slate-600">
              <thead className="bg-slate-50 text-slate-800"><tr><th className="p-3 font-semibold"></th><th className="p-3 font-semibold">Free demo</th><th className="p-3 font-semibold">Registered account</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                <tr><td className="p-3 font-medium text-slate-800">Voices</td><td className="p-3">{TTS.demoVoiceCount} ({listNames(DEMO_VOICE_NAMES)})</td><td className="p-3">{TTS.voiceCount} ({TTS.englishVoiceCount} English, {TTS.hindiVoiceCount} Hindi)</td></tr>
                <tr><td className="p-3 font-medium text-slate-800">Languages</td><td className="p-3" colSpan={2}>{listNames(TTS.languages.map(c => LANGUAGE_NAMES[c]))}</td></tr>
                <tr><td className="p-3 font-medium text-slate-800">Maximum input</td><td className="p-3">{TTS.maxCharsDemo} characters</td><td className="p-3">{TTS.maxCharsRegistered.toLocaleString()} characters, or a .txt file up to {TTS.maxTxtUploadKB} KB</td></tr>
                <tr><td className="p-3 font-medium text-slate-800">Usage</td><td className="p-3">{GUEST_DAILY_LIMITS.tts} generations per day in this browser</td><td className="p-3">No daily demo cap</td></tr>
                <tr><td className="p-3 font-medium text-slate-800">Download</td><td className="p-3">Preview only</td><td className="p-3">{TTS.outputFormat} audio</td></tr>
                <tr><td className="p-3 font-medium text-slate-800">Speech controls</td><td className="p-3" colSpan={2}>{listNames(TTS.controls)} selection</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Available Voices */}
      <section className="py-16 px-6 bg-gradient-to-br from-slate-50 to-blue-50/40">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-6">{TTS.voiceCount} AI Voices Available</h2>
          <p className="text-[15px] text-slate-600 text-center mb-8">All voices are available in the registered workspace. The demo includes {listNames(DEMO_VOICE_NAMES)}.</p>
          {Object.entries(AVAILABLE_VOICES).map(([lang, voices]) => (
            <div key={lang} className="mb-6 last:mb-0">
              <h3 className="text-[15px] font-semibold text-slate-800 mb-3">{lang} ({voices.length} voices)</h3>
              <div className="flex flex-wrap gap-2.5">
                {voices.map(v => (
                  <span key={v} className="px-4 py-2 rounded-xl bg-white border border-slate-200/80 text-[13px] font-medium text-slate-700 shadow-sm">{v}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Use Cases for AI Text to Speech</h2>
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
          <h3 className="text-[15px] font-bold text-slate-900 text-center mt-12 mb-4">Text to speech guides</h3>
          <ul className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3">
            {postsForTool('text-to-speech').map(p => (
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

      {/* Guided Tour Overlay */}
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
              borderRadius: '16px',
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
                    {guideStep === 0 ? 'Select a voice first' : guideStep < GUIDE_STEPS.length - 1 ? 'Next' : 'Got it!'}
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
            <p className="text-[13px] text-slate-500 mb-5">Create a free account to download your generated audio and unlock the full voice studio.</p>
            <div className="space-y-2.5 mb-6">
              {['Download generated audio files', `Access all ${TTS.voiceCount} AI voices`, 'Save projects to your library', `Up to ${TTS.maxCharsRegistered.toLocaleString()} characters per generation`].map((b) => (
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
