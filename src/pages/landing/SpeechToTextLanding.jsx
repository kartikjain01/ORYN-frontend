import { useState, useRef, useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Mic, Upload, Copy, Check, ArrowRight, Sparkles, X, UserPlus, Download,
  Globe, FileAudio, AudioWaveform, SlidersHorizontal, Captions,
  Play, Pause,
} from 'lucide-react';
import LandingLayout from './LandingLayout';
import { gradioCall, gradioUpload } from '../../lib/api';
import { canUseGuest, recordGuestUse, guestUsageLeft } from '../../lib/guestLimiter';

const HF_SPACE = import.meta.env.VITE_HF_STT_SPACE || 'https://kartikjain12345-oryn-caption-engine.hf.space';

const LANGUAGES = [
  { code: 'auto', label: 'Auto Detect' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
];

const USE_CASES = [
  { title: 'Meeting Notes', desc: 'Transcribe meetings and calls instantly. Never miss a key decision or action item again.', icon: '📝' },
  { title: 'Video Subtitles', desc: 'Generate accurate subtitles for YouTube videos, reels, and social media content.', icon: '🎬' },
  { title: 'Podcast Transcription', desc: 'Convert podcast episodes to searchable text for show notes and blog posts.', icon: '🎙️' },
  { title: 'Accessibility', desc: 'Make audio content accessible to deaf and hard-of-hearing audiences with accurate transcription.', icon: '♿' },
];

const FAQS = [
  { q: 'What audio formats are supported?', a: 'The tool supports WAV, MP3, FLAC, OGG, M4A, and most common audio formats. Files are automatically converted during processing.' },
  { q: 'What languages can it transcribe?', a: 'The free demo supports auto-detection across 99+ languages, including English, Hindi, Spanish, French, German, Japanese, Korean, Chinese, Arabic, and more.' },
  { q: 'How accurate is the transcription?', a: 'ORYN uses the Whisper medium model which delivers high accuracy across languages. Auto-detection identifies the spoken language and applies the correct model.' },
  { q: 'Is there a file size or duration limit?', a: 'The free demo supports audio files up to 25MB and 2 minutes in duration. Create a free account for longer recordings (up to 5 minutes) and batch processing.' },
  { q: 'Can I download the transcription?', a: 'The demo lets you copy the transcription text. Create a free account to download as text files and access additional export formats.' },
];

const CROSS_LINKS = [
  { name: 'AI Text to Speech', to: '/text-to-speech', desc: 'Convert text into natural-sounding speech with 13 AI voices in English and Hindi.', icon: AudioWaveform, color: 'from-blue-500 to-indigo-600' },
  { name: 'AI Voice Editor', to: '/voice-editor', desc: 'Remove background noise and enhance recordings with AI-powered processing.', icon: SlidersHorizontal, color: 'from-emerald-500 to-teal-600' },
  { name: 'AI Caption Generator', to: '/caption-generation', desc: 'Auto-generate styled captions and burn subtitles directly onto your video.', icon: Captions, color: 'from-violet-500 to-purple-600' },
];

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_DURATION = 120;

export default function SpeechToTextLanding() {
  const navigate = useNavigate();
  const [audioFile, setAudioFile] = useState(null);
  const [audioName, setAudioName] = useState('');
  const [audioUrl, setAudioUrl] = useState(null);
  const [language, setLanguage] = useState('auto');

  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeProgress, setTranscribeProgress] = useState(0);
  const [transcribeStatus, setTranscribeStatus] = useState('');
  const [transcribeComplete, setTranscribeComplete] = useState(false);

  const [transcript, setTranscript] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [processingTime, setProcessingTime] = useState(0);
  const [copied, setCopied] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState('');

  const [isPlaying, setIsPlaying] = useState(false);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [toast, setToast] = useState('');
  const [guideStep, setGuideStep] = useState(-1);
  const [guideRect, setGuideRect] = useState(null);

  const fileInputRef = useRef(null);
  const uploadAreaRef = useRef(null);
  const langSelectRef = useRef(null);
  const actionBtnRef = useRef(null);
  const outputPanelRef = useRef(null);
  const outputRef = useRef(null);
  const demoSectionRef = useRef(null);
  const playbackAudioRef = useRef(null);
  const ctaBtnRef = useRef(null);

  const [waveHeights] = useState(() => Array.from({ length: 60 }, () => Math.random() * 20 + 6));

  const showToast = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); }, []);

  const handleFileSelect = (file) => {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      showToast('File too large. Maximum size is 25MB.');
      return;
    }
    const a = new Audio();
    a.src = URL.createObjectURL(file);
    a.addEventListener('loadedmetadata', () => {
      if (isFinite(a.duration) && a.duration > MAX_DURATION) {
        showToast('Audio too long. Demo limit is 2 minutes. Sign up for longer files.');
        URL.revokeObjectURL(a.src);
        return;
      }
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioFile(file);
      setAudioName(file.name);
      setAudioUrl(a.src);
      setTranscribeComplete(false);
      setTranscribeProgress(0);
      setTranscribeStatus('');
      setTranscript('');
    });
    a.addEventListener('error', () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioFile(file);
      setAudioName(file.name);
      setAudioUrl(URL.createObjectURL(file));
      setTranscribeComplete(false);
      setTranscribeProgress(0);
      setTranscribeStatus('');
      setTranscript('');
      setTranscriptionError('');
      setIsPlaying(false);
      setAudioDuration(0);
      setAudioCurrentTime(0);
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('audio/')) handleFileSelect(file);
  };

  const togglePlayback = () => {
    const audio = playbackAudioRef.current;
    if (!audio || !audioUrl) return;
    if (isPlaying) audio.pause();
    else audio.play().catch(() => {});
  };

  useEffect(() => {
    if (transcribeComplete && outputRef.current) {
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
    }
  }, [transcribeComplete]);

  // Guide init
  useEffect(() => {
    const seen = localStorage.getItem('oryn-stt-guide-seen');
    if (!seen) {
      setTimeout(() => {
        const el = demoSectionRef.current;
        if (el) window.scrollTo({ top: el.offsetTop - 80, behavior: 'smooth' });
        setTimeout(() => setGuideStep(0), 900);
      }, 1000);
    }
  }, []);

  const GUIDE_STEPS = [
    { ref: uploadAreaRef, title: 'Upload Your Audio', desc: 'Drop an audio file here or click to browse. Supports WAV, MP3, FLAC, and more.', position: 'bottom' },
    { ref: langSelectRef, title: 'Pick a Language', desc: 'Choose the spoken language or leave on "Auto Detect" to let the AI figure it out.', position: 'bottom' },
    { ref: actionBtnRef, title: 'Start Transcription', desc: 'Hit this button and your audio will be transcribed by our AI engine.', position: 'top' },
    { ref: outputPanelRef, title: 'Get Your Text', desc: 'The transcription appears here. Sign up to copy, download, and save your transcriptions.', position: 'left' },
    { ref: ctaBtnRef, title: 'Ready for More?', desc: 'Sign up for free to unlock all 99+ languages, batch processing, and download options.', position: 'top' },
  ];

  const canAdvanceGuide = guideStep === 0 ? audioFile !== null : guideStep === 2 ? false : true;
  const advanceGuide = () => {
    if (!canAdvanceGuide) return;
    if (guideStep < GUIDE_STEPS.length - 1) setGuideStep(guideStep + 1);
    else { setGuideStep(-1); localStorage.setItem('oryn-stt-guide-seen', '1'); }
  };
  const skipGuide = () => { setGuideStep(-1); localStorage.setItem('oryn-stt-guide-seen', '1'); };

  useEffect(() => {
    if (guideStep < 0) { setGuideRect(null); return; }
    const refs = [uploadAreaRef, langSelectRef, actionBtnRef, outputPanelRef, ctaBtnRef];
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
    const onKey = (e) => { if (e.key === 'Escape') skipGuide(); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', measure); document.removeEventListener('keydown', onKey); };
  }, [guideStep]);

  // Auto-advance guide when file is uploaded
  useEffect(() => {
    if (guideStep === 0 && audioFile) {
      const t = setTimeout(() => setGuideStep(1), 600);
      return () => clearTimeout(t);
    }
  }, [guideStep, audioFile]);
  useEffect(() => {
    if (guideStep === 2 && isTranscribing) {
      const t = setTimeout(() => setGuideStep(3), 600);
      return () => clearTimeout(t);
    }
  }, [guideStep, isTranscribing]);
  useEffect(() => {
    if (guideStep === 3 && transcript) {
      const t = setTimeout(() => setGuideStep(4), 1200);
      return () => clearTimeout(t);
    }
  }, [guideStep, transcript]);

  const handleTranscribe = async () => {
    if (isTranscribing || !audioFile) return;

    if (!canUseGuest('stt')) {
      setTranscriptionError(`Daily free limit reached (${guestUsageLeft('stt')} left). Sign up for unlimited access.`);
      return;
    }

    setIsTranscribing(true);
    setTranscribeProgress(0);
    setTranscribeStatus('Preparing audio...');
    setTranscriptionError('');

    try {
      setTranscribeProgress(10);
      setTranscribeStatus('Uploading audio file...');

      const uploaded = await gradioUpload(HF_SPACE, audioFile);

      setTranscribeProgress(30);
      setTranscribeStatus('Connecting to AI engine...');
      await new Promise((r) => setTimeout(r, 300));

      setTranscribeProgress(50);
      setTranscribeStatus('Transcribing audio...');

      const resultData = await gradioCall(HF_SPACE, 'transcribe', [
        uploaded, language, 'guest',
      ]);

      setTranscribeProgress(90);
      setTranscribeStatus('Processing results...');

      const [textResult, infoStr] = resultData;
      const info = JSON.parse(infoStr);

      if (!info.success) throw new Error(info.error || 'Transcription failed');

      setTranscript(info.text || textResult);
      setDetectedLang(info.language || '');
      setConfidence(info.confidence || 0);
      setProcessingTime(info.processing_time || 0);
      setTranscribeProgress(100);
      setTranscribeStatus('Transcription complete!');
      recordGuestUse('stt');
      setTimeout(() => {
        setIsTranscribing(false);
        setTranscribeComplete(true);
      }, 300);
    } catch (err) {
      console.error('Transcription failed:', err);
      setIsTranscribing(false);
      setTranscribeProgress(0);
      setTranscriptionError(err.message || 'Transcription failed. Please try again.');
      showToast(err.message || 'Transcription failed. Please try again.');
    }
  };

  const copyTranscript = () => {
    navigator.clipboard.writeText(transcript);
    setCopied(true);
    showToast('Transcription copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const resetAll = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioFile(null);
    setAudioName('');
    setAudioUrl(null);
    setLanguage('auto');
    setTranscribeComplete(false);
    setTranscribeProgress(0);
    setTranscribeStatus('');
    setTranscript('');
    setDetectedLang('');
    setConfidence(0);
    setProcessingTime(0);
    setCopied(false);
    setTranscriptionError('');
    setIsPlaying(false);
    setAudioDuration(0);
    setAudioCurrentTime(0);
  };

  const canTranscribe = audioFile !== null;
  const currentStep = !canTranscribe ? 1 : !transcribeComplete ? 2 : 3;

  const STEPS = [
    { n: 1, label: 'Upload audio' },
    { n: 2, label: 'Transcribe' },
    { n: 3, label: 'Your text' },
  ];

  return (
    <LandingLayout>
      <Helmet>
        <title>AI Speech to Text Transcription | ORYN Engine</title>
        <meta name="description" content="Transcribe audio to text instantly with ORYN Engine. Supports 99+ languages with auto-detection. Upload any audio file and get accurate transcription — free, no signup." />
        <link rel="canonical" href="https://www.orynengine.com/speech-to-text" />
        <meta property="og:title" content="AI Speech to Text Transcription | ORYN Engine" />
        <meta property="og:description" content="Transcribe audio to text instantly with ORYN Engine. Supports 99+ languages with auto-detection." />
        <meta property="og:url" content="https://www.orynengine.com/speech-to-text" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AI Speech to Text Transcription | ORYN Engine" />
        <meta name="twitter:description" content="Transcribe audio to text instantly with ORYN Engine." />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": FAQS.map(f => ({
            "@type": "Question",
            "name": f.q,
            "acceptedAnswer": { "@type": "Answer", "text": f.a }
          }))
        })}</script>
      </Helmet>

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
            AI Speech to Text Transcription
          </h1>
          <p className="mt-4 text-[15px] text-slate-600 leading-relaxed max-w-xl mx-auto">
            Upload any audio file and get accurate transcription in seconds. Supports 99+ languages with automatic detection — no signup needed.
          </p>
        </div>
      </section>

      {/* Interactive Demo */}
      <section className="relative py-10 px-4 sm:px-6 overflow-hidden bg-slate-50">
        <div className="max-w-6xl mx-auto relative">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200/50">
              <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" /></span>
              <span className="text-[12px] font-semibold text-blue-700">Live Demo — Try it now</span>
            </div>
          </div>
          {/* Mode toggle */}
          <div className="flex justify-center mb-4">
            <div className="inline-flex items-center rounded-full bg-white border border-slate-200/60 p-1 shadow-[0_2px_12px_rgba(0,0,0,0.1)]">
              <button onClick={() => navigate('/text-to-speech')} className="px-5 py-2 rounded-full text-[13px] font-medium text-slate-500 hover:text-slate-700 transition-colors cursor-pointer">
                Text to Speech
              </button>
              <span className="px-5 py-2 rounded-full text-[13px] font-semibold bg-blue-600 text-white shadow-sm">
                Speech to Text
              </span>
            </div>
          </div>
          <div className="relative rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* LEFT: Input Panel */}
              <div className="p-6 sm:p-7 bg-white">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
                    <Mic size={16} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold text-slate-900">Upload Audio</h2>
                    <p className="text-[11px] text-slate-500">Select an audio file to transcribe</p>
                  </div>
                </div>

                {/* File Upload */}
                <div ref={uploadAreaRef} className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[11px] font-bold">1</span>
                    <span className="text-[12px] font-semibold text-slate-700">Choose audio file</span>
                  </div>
                  {!audioFile ? (
                    <div
                      onDrop={handleDrop}
                      onDragOver={(e) => e.preventDefault()}
                      onClick={() => fileInputRef.current?.click()}
                      className="relative flex flex-col items-center justify-center gap-3 p-8 rounded-xl border-2 border-dashed border-slate-200 bg-gradient-to-b from-white to-slate-50 hover:border-blue-300 hover:bg-blue-50/30 cursor-pointer transition-all duration-200"
                    >
                      <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={(e) => handleFileSelect(e.target.files?.[0])} />
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                        <Upload size={20} className="text-slate-400" />
                      </div>
                      <div className="text-center">
                        <p className="text-[13px] font-semibold text-slate-700">Drop audio file here or click to browse</p>
                        <p className="text-[11px] text-slate-400 mt-1">WAV, MP3, FLAC, OGG, M4A — up to 25MB</p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border-2 border-blue-600 bg-gradient-to-b from-blue-50 to-white p-4">
                      <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={(e) => handleFileSelect(e.target.files?.[0])} />
                      <audio
                        ref={playbackAudioRef}
                        src={audioUrl}
                        onLoadedMetadata={(e) => setAudioDuration(e.target.duration)}
                        onTimeUpdate={(e) => setAudioCurrentTime(e.target.currentTime)}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                        onEnded={() => setIsPlaying(false)}
                      />
                      <div className="flex items-center gap-3">
                        <button onClick={(e) => { e.stopPropagation(); togglePlayback(); }} className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm shrink-0 hover:scale-105 active:scale-95 transition-transform cursor-pointer">
                          {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-bold text-slate-900 truncate">{audioName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[11px] text-slate-400">{(audioFile.size / (1024 * 1024)).toFixed(1)} MB</span>
                            {audioDuration > 0 && (
                              <span className="text-[11px] text-slate-400">
                                {Math.floor(audioCurrentTime / 60)}:{String(Math.floor(audioCurrentTime % 60)).padStart(2, '0')} / {Math.floor(audioDuration / 60)}:{String(Math.floor(audioDuration % 60)).padStart(2, '0')}
                              </span>
                            )}
                          </div>
                        </div>
                        <button onClick={() => fileInputRef.current?.click()} className="text-[11px] font-medium text-blue-600 hover:text-blue-800 transition-colors cursor-pointer shrink-0">
                          Change
                        </button>
                      </div>
                      {audioDuration > 0 && (
                        <div className="mt-3 h-1 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-600 rounded-full transition-all duration-150" style={{ width: `${(audioCurrentTime / audioDuration) * 100}%` }} />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Language Selection */}
                <div ref={langSelectRef} className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[11px] font-bold">2</span>
                    <span className="text-[12px] font-semibold text-slate-700">Select language</span>
                  </div>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-slate-50/80 border border-slate-200/60 rounded-xl p-3 text-[13px] text-slate-800 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100/50 transition-all duration-200 cursor-pointer"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>{l.label}</option>
                    ))}
                  </select>
                </div>

                {/* Action Button */}
                <button
                  ref={actionBtnRef}
                  onClick={() => { if (canTranscribe && !transcribeComplete) handleTranscribe(); }}
                  disabled={!canTranscribe || isTranscribing || transcribeComplete}
                  className={`w-full py-3.5 rounded-xl text-white text-[14px] font-semibold transition-all duration-200 ${
                    !canTranscribe || isTranscribing || transcribeComplete
                      ? 'bg-slate-300 opacity-50 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:shadow-[0_8px_28px_rgba(37,99,235,0.45)] hover:-translate-y-0.5 active:scale-[0.98]'
                  }`}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Sparkles size={15} />
                    {!canTranscribe ? 'Upload an audio file first' : isTranscribing ? 'Transcribing...' : transcribeComplete ? 'Transcribed!' : 'Transcribe Audio'}
                  </span>
                </button>

                {transcriptionError && (
                  <p className="mt-3 text-[12px] text-red-500 text-center">{transcriptionError}</p>
                )}
              </div>

              {/* RIGHT: Output Panel (Dark) */}
              <div ref={outputPanelRef} className="p-6 sm:p-7 bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 flex flex-col relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />

                <div className="relative flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                    <FileAudio size={16} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold text-white">Transcription</h2>
                    <p className="text-[11px] text-blue-200/70">AI-generated text output</p>
                  </div>
                </div>

                {!transcribeComplete && !isTranscribing ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="flex items-center gap-[3px] h-16 mb-6 opacity-25">
                      {waveHeights.map((h, i) => <div key={i} className="rounded-full bg-white" style={{ width: '3px', height: `${h * 1.2}px` }} />)}
                    </div>
                    <p className="text-[15px] font-semibold text-white/60 mb-2">Waiting for audio</p>
                    <p className="text-[12px] text-blue-200/50 max-w-[260px]">
                      {!canTranscribe ? 'Upload an audio file to get started' : 'Hit "Transcribe Audio" to begin'}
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
                ) : isTranscribing && !transcribeComplete ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="flex items-center gap-[3px] h-16 mb-6">
                      {waveHeights.map((h, i) => (
                        <div key={i} className="rounded-full bg-white animate-pulse" style={{ width: '3px', height: `${h * 1.2}px`, animationDelay: `${i * 30}ms`, opacity: 0.5 }} />
                      ))}
                    </div>
                    <p className="text-[16px] font-bold text-white mb-1">Transcribing Audio...</p>
                    <p className="text-[12px] text-blue-200/60 mb-5">{transcribeStatus}</p>
                    <div className="w-full max-w-[280px]">
                      <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-white rounded-full transition-all duration-700 ease-out" style={{ width: `${transcribeProgress}%` }} />
                      </div>
                      <p className="text-[12px] text-white font-semibold mt-2 tabular-nums">{transcribeProgress}%</p>
                    </div>
                  </div>
                ) : (
                  <div ref={outputRef} className="relative flex-1 flex flex-col animate-[slideUp_0.4s_ease-out]">
                    <div className="bg-white/10 rounded-xl px-4 py-5 border border-white/10 backdrop-blur-sm mb-4 flex-1 overflow-auto max-h-[320px]">
                      <p className="text-[13px] text-white/90 leading-relaxed whitespace-pre-wrap">{transcript}</p>
                    </div>

                    <div className="flex items-center gap-4 mb-4 px-1 flex-wrap">
                      {detectedLang && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-blue-200/50">Language:</span>
                          <span className="text-[11px] font-semibold text-white/80">{detectedLang.toUpperCase()}</span>
                        </div>
                      )}
                      {confidence > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-blue-200/50">Confidence:</span>
                          <span className="text-[11px] font-semibold text-white/80">{Math.round(confidence * 100)}%</span>
                        </div>
                      )}
                      {processingTime > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-blue-200/50">Time:</span>
                          <span className="text-[11px] font-semibold text-white/80">{processingTime}s</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 ml-auto">
                        <span className="text-[11px] text-blue-200/50">Free uses left:</span>
                        <span className="text-[11px] font-semibold text-emerald-300">{guestUsageLeft('stt')}</span>
                      </div>
                    </div>

                    <div className="mt-auto space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          onClick={() => setShowLoginModal(true)}
                          className="py-3.5 rounded-xl bg-white text-blue-700 text-[14px] font-bold shadow-[0_4px_20px_rgba(255,255,255,0.2)] hover:shadow-[0_8px_32px_rgba(255,255,255,0.3)] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200"
                        >
                          <span className="flex items-center justify-center gap-2">
                            <Copy size={15} /> Copy
                          </span>
                        </button>
                        <button
                          onClick={() => setShowLoginModal(true)}
                          className="py-3.5 rounded-xl bg-white/15 border border-white/20 text-white text-[14px] font-bold hover:bg-white/25 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200"
                        >
                          <span className="flex items-center justify-center gap-2">
                            <Download size={15} /> Download
                          </span>
                        </button>
                      </div>
                      <button onClick={resetAll} className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-white/50 hover:text-white hover:bg-white/10 transition-all duration-200">
                        Transcribe another file
                      </button>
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
          <p className="text-[15px] text-slate-600 mb-8">Sign up to access batch transcription, download text files, and process longer recordings.</p>
          <Link ref={ctaBtnRef} to="/register" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:-translate-y-0.5 transition-all duration-200">
            Get Started Free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">How AI Speech to Text Works</h2>

          <h3 className="text-[17px] font-semibold text-slate-800 mb-2">Whisper-Powered Transcription</h3>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">ORYN Engine uses OpenAI&apos;s Whisper model — one of the most accurate speech recognition systems available — to transcribe your audio. Unlike older ASR tools that struggle with accents and background noise, Whisper delivers robust performance across diverse audio conditions. Whether you&apos;re transcribing a studio-quality podcast or a noisy meeting recording, the AI engine extracts clean, accurate text with natural sentence segmentation.</p>

          <h3 className="text-[17px] font-semibold text-slate-800 mb-2">99+ Languages with Auto-Detection</h3>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">Speak in any language — ORYN detects it automatically. The speech-to-text engine supports over 99 languages including English, Hindi, Spanish, French, German, Japanese, Korean, Chinese, Arabic, and many more. Language detection happens during the first few seconds of audio, and the correct recognition model is applied seamlessly. This makes it ideal for multilingual teams, international content, and mixed-language recordings.</p>

          <h3 className="text-[17px] font-semibold text-slate-800 mb-2">Fast, Private Processing</h3>
          <p className="text-[14.5px] text-slate-600 leading-[1.8]">Your audio is processed securely and efficiently. The AI engine uses Voice Activity Detection (VAD) to skip silences and focus on speech, delivering transcriptions faster. Combined with optimized int8 inference, even longer audio files are processed in seconds rather than minutes. No audio data is stored after processing — your recordings remain private.</p>
        </div>
      </section>

      {/* Supported Languages */}
      <section className="py-16 px-6 bg-gradient-to-br from-slate-50 to-blue-50/40">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-6">99+ Languages Supported</h2>
          <p className="text-[15px] text-slate-600 text-center mb-8">Auto-detect or manually select from the most popular languages.</p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {['English', 'Hindi', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Japanese', 'Korean', 'Chinese', 'Arabic', 'Russian', 'Turkish', 'Polish', 'Dutch', 'Czech', 'Tamil', 'Telugu', 'Bengali', 'Marathi', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi', 'Urdu'].map((lang) => (
              <span key={lang} className="px-4 py-2 rounded-xl bg-white border border-slate-200/80 text-[13px] font-medium text-slate-700 shadow-sm">{lang}</span>
            ))}
            <span className="px-4 py-2 rounded-xl bg-blue-50 border border-blue-200/60 text-[13px] font-semibold text-blue-700 shadow-sm">+ 74 more</span>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Use Cases for AI Speech to Text</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {USE_CASES.map((uc) => (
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
          <p className="text-[15px] text-slate-500 text-center mb-10">Everything creators need — in one powerful studio.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {CROSS_LINKS.map((s) => (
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
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((faq) => (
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
                    {guideStep === 0 ? 'Upload a file first' : guideStep < GUIDE_STEPS.length - 1 ? 'Next' : 'Got it!'}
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
              <h2 className="text-lg font-bold text-slate-900">Sign Up for More</h2>
              <button onClick={() => setShowLoginModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"><X size={18} /></button>
            </div>
            <p className="text-[13px] text-slate-500 mb-5">Create a free account to unlock batch transcription, download text files, and process longer recordings.</p>
            <div className="space-y-2.5 mb-6">
              {['Transcribe longer recordings', 'Batch process multiple files', 'Download transcription files', 'Save to your library'].map((b) => (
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
            <p className="text-[11px] text-slate-400 text-center mt-3">Already have an account? <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link></p>
          </div>
        </div>
      )}
    </LandingLayout>
  );
}
