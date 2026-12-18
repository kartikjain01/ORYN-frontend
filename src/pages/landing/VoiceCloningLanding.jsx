import { useState, useRef, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Mic, Upload, Play, Pause, Download, AudioWaveform,
  Sparkles, X, UserPlus, Check, ArrowRight, Mic2, Waves,
  SlidersHorizontal, Captions,
} from 'lucide-react';
import LandingLayout from './LandingLayout';
import { gradioCall, gradioUpload, gradioFileUrl } from '../../lib/api';
import { canUseGuest, recordGuestUse, guestUsageLeft } from '../../lib/guestLimiter';
import { savePendingDownload } from '../../lib/pendingDownload';
import { VOICE_CLONE, TTS, EVIDENCE_SAMPLES, GUEST_DAILY_LIMITS, cloneLanguageNames, listNames, formatSeconds } from '../../config/productSpecs';

const HF_SPACE = import.meta.env.VITE_HF_ORYN_SPACE || 'https://kartikjain12345-oryn-voice-gen.hf.space';

/* Sample references are synthetic recordings generated with ORYN's own
   TTS voices (not real people), so the demo never clones a person who
   has not consented. */
const SAMPLE_VOICES = [
  { id: 'michael-ref', name: 'Michael', desc: 'Synthetic reference made with ORYN TTS', tag: 'Male · English', color: 'from-blue-500 to-indigo-600', audio: '/audio/reference-michael.mp3' },
  { id: 'bella-ref', name: 'Bella', desc: 'Synthetic reference made with ORYN TTS', tag: 'Female · English', color: 'from-violet-500 to-purple-600', audio: '/audio/reference-bella.mp3' },
  { id: 'omega-ref', name: 'Omega', desc: 'Synthetic Hindi reference made with ORYN TTS', tag: 'Male · Hindi', color: 'from-emerald-500 to-teal-600', audio: '/audio/reference-omega.mp3' },
];

const SAMPLE_TEXT = 'Welcome to ORYN Engine. Hear your cloned voice speak with natural AI synthesis.';
const MAX_FILE_SIZE = VOICE_CLONE.maxUploadMB * 1024 * 1024;
const MAX_DURATION = VOICE_CLONE.maxReferenceSeconds;
const MAX_TEXT = VOICE_CLONE.maxCharsDemo;
const REGISTERED_LANGS = cloneLanguageNames('registered');
const DEMO_LANGS = cloneLanguageNames('demo');

const USE_CASES = [
  { title: 'Video Narration', desc: 'Produce consistent voiceovers for YouTube, social media, or training videos without re-recording.', icon: '🎬' },
  { title: 'Multilingual Content', desc: `In the registered workspace, choose an output language from ${REGISTERED_LANGS.length} supported options. Pronunciation quality varies by language and reference recording.`, icon: '🌍' },
  { title: 'Podcast Production', desc: 'With the host\'s permission, generate short intros, outros or corrections. Review every clip before publishing.', icon: '🎙️' },
  { title: 'Course Narration', desc: 'Draft narration for lessons and explainers using your own voice, then re-record any lines that need a more natural delivery.', icon: '📚' },
];


const FAQS = [
  { q: 'What audio formats are supported for voice cloning?', a: 'ORYN Engine accepts MP3 and WAV files. You can also record your voice directly in the browser using your microphone.' },
  { q: 'How long can the voice sample be?', a: `Reference recordings can be up to ${formatSeconds(VOICE_CLONE.maxReferenceSeconds)} long and ${VOICE_CLONE.maxUploadMB} MB. We have not published a minimum length; a clear recording of one speaker matters more than length.` },
  { q: 'Which languages can the cloned voice speak?', a: `The public demo generates ${listNames(DEMO_LANGS)} speech only. In the registered workspace you can choose from ${REGISTERED_LANGS.length} output languages: ${listNames(REGISTERED_LANGS)}. Quality varies by language.` },
  { q: 'Can I download the cloned audio?', a: 'The demo lets you preview your cloned voice. Create a free account to download audio files.' },
  { q: 'Does ORYN Engine remove background noise?', a: 'The reference recording is cleaned before the voice profile is built, but heavy noise, music or overlapping speakers will still reduce quality. For separate noise reduction, try the Voice Editor.' },
  { q: 'Whose voice can I clone?', a: 'Only your own voice, or a voice you have explicit permission to use. The demo asks you to confirm this before an uploaded or recorded sample is processed.' },
];

const CROSS_LINKS = [
  { name: 'AI Text to Speech', to: '/text-to-speech', desc: `Convert written scripts into spoken audio with ${TTS.voiceCount} AI voices in English and Hindi.`, icon: Waves, color: 'from-amber-500 to-orange-600' },
  { name: 'AI Voice Editor', to: '/voice-editor', desc: 'Reduce background noise in recorded speech and compare the result with the original.', icon: SlidersHorizontal, color: 'from-emerald-500 to-teal-600' },
  { name: 'AI Caption Generator', to: '/caption-generation', desc: 'Transcribe speech in a video and apply a caption style.', icon: Captions, color: 'from-violet-500 to-purple-600' },
];

export default function VoiceCloningLanding() {
  const [voiceTab, setVoiceTab] = useState('samples');
  const [selectedSample, setSelectedSample] = useState(null);
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);
  const [audioDuration, setAudioDuration] = useState('0:00');

  const [previewingVoice, setPreviewingVoice] = useState(null);
  const previewAudioRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);

  const sourceAudioRef = useRef(null);
  const [isSourcePlaying, setIsSourcePlaying] = useState(false);
  const [sourceCurrentTime, setSourceCurrentTime] = useState(0);
  const [sourceDuration, setSourceDuration] = useState(0);

  const [isCloning, setIsCloning] = useState(false);
  const [cloneProgress, setCloneProgress] = useState(0);
  const [cloneStatus, setCloneStatus] = useState('');
  const [cloneComplete, setCloneComplete] = useState(false);

  const [text, setText] = useState(SAMPLE_TEXT);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateProgress, setGenerateProgress] = useState(0);
  const [generateStatus, setGenerateStatus] = useState('');
  const [generateComplete, setGenerateComplete] = useState(false);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [toast, setToast] = useState('');
  const [guideStep, setGuideStep] = useState(-1);
  const [guideRect, setGuideRect] = useState(null);
  const [outputAudioUrl, setOutputAudioUrl] = useState(null);
  const [isOutputPlaying, setIsOutputPlaying] = useState(false);
  const [outputDuration, setOutputDuration] = useState(0);
  const [outputCurrentTime, setOutputCurrentTime] = useState(0);
  const [voiceId, setVoiceId] = useState(null);
  const [consentGiven, setConsentGiven] = useState(false);

  const fileInputRef = useRef(null);
  const outputAudioRef = useRef(null);
  const cloneRef = useRef(null);
  const generateRef = useRef(null);
  const outputRef = useRef(null);
  const voiceCardsRef = useRef(null);
  const textAreaRef = useRef(null);
  const actionBtnRef = useRef(null);
  const outputPanelRef = useRef(null);
  const demoSectionRef = useRef(null);
  const ctaBtnRef = useRef(null);

  const voiceReady = selectedSample !== null || file !== null;
  const currentStep = !voiceReady ? 1 : !cloneComplete ? 2 : !generateComplete ? 3 : 4;

  const [waveHeights] = useState(() => Array.from({ length: 60 }, () => Math.random() * 20 + 6));

  const showToast = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); }, []);
  const formatTime = (t) => (!t || !isFinite(t)) ? '0:00' : `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;

  useEffect(() => { if (voiceReady && !cloneComplete && cloneRef.current) setTimeout(() => cloneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200); }, [voiceReady, cloneComplete]);
  useEffect(() => { if (cloneComplete && !generateComplete && generateRef.current) setTimeout(() => generateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200); }, [cloneComplete, generateComplete]);
  useEffect(() => { if (generateComplete && outputRef.current) setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200); }, [generateComplete]);

  useEffect(() => {
    const seen = localStorage.getItem('oryn-vc-guide-seen');
    if (!seen) {
      setTimeout(() => {
        const el = demoSectionRef.current;
        if (el) window.scrollTo({ top: el.offsetTop - 80, behavior: 'smooth' });
        setTimeout(() => setGuideStep(0), 900);
      }, 1000);
    }
  }, []);

  const GUIDE_STEPS = [
    { ref: voiceCardsRef, title: 'Pick a Voice', desc: 'Choose from sample voices, upload your own audio, or record directly in the browser.', position: 'bottom' },
    { ref: textAreaRef, title: 'Your Text is Ready', desc: "We've pre-filled a sample script. Feel free to edit it or paste your own.", position: 'bottom' },
    { ref: actionBtnRef, title: 'Clone & Generate', desc: "One click clones the voice and generates your audio — that's it!", position: 'top' },
    { ref: outputPanelRef, title: 'Get Your Audio', desc: 'Preview the result here, then download. Sign up to save voice profiles.', position: 'left' },
    { ref: ctaBtnRef, title: 'Ready for More?', desc: 'Sign up for free to save voice profiles, download audio, and manage your projects.', position: 'top' },
  ];

  const canAdvanceGuide = guideStep === 0 ? voiceReady : guideStep === 2 ? false : true;
  const advanceGuide = () => {
    if (!canAdvanceGuide) return;
    if (guideStep < GUIDE_STEPS.length - 1) setGuideStep(guideStep + 1);
    else { setGuideStep(-1); localStorage.setItem('oryn-vc-guide-seen', '1'); }
  };
  const skipGuide = () => { setGuideStep(-1); localStorage.setItem('oryn-vc-guide-seen', '1'); };

  // Measure & track highlighted element position
  useEffect(() => {
    if (guideStep < 0) { setGuideRect(null); return; }
    const refs = [voiceCardsRef, textAreaRef, actionBtnRef, outputPanelRef, ctaBtnRef];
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
    const onKey = (e) => { if (e.key === 'Escape') { setGuideStep(-1); localStorage.setItem('oryn-vc-guide-seen', '1'); } };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', measure); document.removeEventListener('keydown', onKey); };
  }, [guideStep]);

  // Auto-advance guide when user performs each action
  useEffect(() => {
    if (guideStep === 0 && voiceReady) {
      const t = setTimeout(() => setGuideStep(1), 600);
      return () => clearTimeout(t);
    }
  }, [guideStep, voiceReady]);
  useEffect(() => {
    if (guideStep === 2 && (isCloning || isGenerating)) {
      const t = setTimeout(() => setGuideStep(3), 600);
      return () => clearTimeout(t);
    }
  }, [guideStep, isCloning, isGenerating]);
  useEffect(() => {
    if (guideStep === 3 && generateComplete) {
      const t = setTimeout(() => setGuideStep(4), 2500);
      return () => clearTimeout(t);
    }
  }, [guideStep, generateComplete]);

  const resetStates = useCallback(() => { setCloneComplete(false); setCloneProgress(0); setCloneStatus(''); setGenerateComplete(false); setGenerateProgress(0); setGenerateStatus(''); }, []);

  const validateAndSetFile = useCallback((f) => {
    if (f.size > MAX_FILE_SIZE) { showToast(`File too large (${(f.size / 1024 / 1024).toFixed(1)} MB). Max 25 MB.`); return; }
    const url = URL.createObjectURL(f);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = url;
    audio.onloadedmetadata = () => {
      if (isFinite(audio.duration) && audio.duration > MAX_DURATION) { showToast(`Audio too long. Max 2 minutes.`); URL.revokeObjectURL(url); return; }
      setFile(f); setAudioPreviewUrl(url); setFileName(f.name); setSelectedSample(null); resetStates();
    };
  }, [showToast, resetStates]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setFile(new File([blob], 'recording.webm', { type: 'audio/webm' }));
        setAudioPreviewUrl(URL.createObjectURL(blob)); setFileName('recording.webm'); setSelectedSample(null); resetStates();
      };
      recorder.start(); setIsRecording(true);
    } catch { showToast('Microphone access denied'); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    if (mediaStreamRef.current) mediaStreamRef.current.getTracks().forEach((t) => t.stop());
    setIsRecording(false);
  };

  const toggleSourcePlay = () => { if (!sourceAudioRef.current) return; sourceAudioRef.current.paused ? sourceAudioRef.current.play() : sourceAudioRef.current.pause(); };

  const selectSample = (id) => { setSelectedSample(id); setFile(null); setFileName(''); setAudioPreviewUrl(null); resetStates(); };

  const togglePreview = (voiceId, e) => {
    e.stopPropagation();
    if (previewingVoice === voiceId) {
      previewAudioRef.current?.pause();
      setPreviewingVoice(null);
    } else {
      const voice = SAMPLE_VOICES.find(v => v.id === voiceId);
      if (!voice) return;
      if (previewAudioRef.current) { previewAudioRef.current.pause(); }
      const audio = new Audio(voice.audio);
      previewAudioRef.current = audio;
      audio.onended = () => setPreviewingVoice(null);
      audio.play();
      setPreviewingVoice(voiceId);
    }
  };

  const getAudioFile = async () => {
    if (file) return file;
    if (selectedSample) {
      const voice = SAMPLE_VOICES.find(v => v.id === selectedSample);
      if (!voice) throw new Error('Sample voice not found');
      const res = await fetch(voice.audio);
      const blob = await res.blob();
      return new File([blob], `${voice.name}.mp3`, { type: 'audio/mpeg' });
    }
    throw new Error('No audio source selected');
  };

  const handleClone = async (autoGenerate = false) => {
    if (isCloning) return;
    if (!canUseGuest('clone')) {
      showToast('Daily free limit reached. Create a free account to continue.');
      setShowLoginModal(true);
      return;
    }
    if (!selectedSample && !consentGiven) {
      showToast('Please confirm you own this voice or have permission to use it.');
      return;
    }
    setIsCloning(true); setCloneProgress(0); setCloneStatus('Uploading voice...');
    try {
      const audioFile = await getAudioFile();
      setCloneProgress(20);

      const uploadedPath = await gradioUpload(HF_SPACE, audioFile);
      setCloneProgress(40); setCloneStatus('Processing voice...');

      const uploadResult = await gradioCall(HF_SPACE, 'clone_upload_voice', [uploadedPath]);
      const [vid, uploadInfoStr] = uploadResult;
      const uploadInfo = JSON.parse(uploadInfoStr);
      if (!uploadInfo.success || !vid) throw new Error('Upload failed');

      setVoiceId(vid);
      setCloneProgress(70); setCloneStatus('Building voice profile...');

      const buildResult = await gradioCall(HF_SPACE, 'clone_build_voice', [vid]);
      const buildInfoStr = Array.isArray(buildResult) ? buildResult[0] : buildResult;
      const buildInfo = JSON.parse(typeof buildInfoStr === 'string' ? buildInfoStr : JSON.stringify(buildInfoStr));
      if (!buildInfo.success) throw new Error(buildInfo.error || 'Build failed');

      setCloneProgress(100); setCloneStatus('Voice cloned successfully!');
      setTimeout(() => { setIsCloning(false); setCloneComplete(true); if (autoGenerate) setTimeout(() => handleGenerate(vid), 300); }, 300);
    } catch (err) {
      console.error('Clone failed:', err);
      setIsCloning(false); setCloneProgress(0);
      showToast(err.message || 'Voice cloning failed. Please try again.');
    }
  };

  const handleGenerate = async (vid) => {
    const activeVoiceId = vid || voiceId;
    if (isGenerating || !text.trim() || !activeVoiceId) return;
    setIsGenerating(true); setGenerateProgress(0); setGenerateStatus('Analyzing text...');
    try {
      setGenerateProgress(25);
      setGenerateStatus('Synthesizing voice...');

      const resultData = await gradioCall(HF_SPACE, 'clone_generate', [
        activeVoiceId, text.replace(/\n/g, ' '), 'guest', 'en',
      ]);

      setGenerateProgress(80); setGenerateStatus('Processing audio...');

      const [audioFileData, jsonStr] = resultData;
      const info = JSON.parse(jsonStr);
      if (!info.success) throw new Error(info.error || 'Generation failed');

      const finalUrl = info.audio_url || gradioFileUrl(HF_SPACE, audioFileData);
      if (!finalUrl) throw new Error('No audio URL in response');

      setOutputAudioUrl(finalUrl);
      setGenerateProgress(100); setGenerateStatus('Audio generated!');
      recordGuestUse('clone');
      setTimeout(() => { setIsGenerating(false); setGenerateComplete(true); }, 300);
    } catch (err) {
      console.error('Generation failed:', err);
      setIsGenerating(false); setGenerateProgress(0);
      showToast(err.message || 'Generation failed. Please try again.');
    }
  };

  const toggleOutputPlayback = () => {
    const audio = outputAudioRef.current;
    if (!audio || !outputAudioUrl) return;
    if (isOutputPlaying) { audio.pause(); } else { audio.play().catch(() => {}); }
  };

  const resetAll = () => { setSelectedSample(null); setFile(null); setFileName(''); setAudioPreviewUrl(null); resetStates(); setText(SAMPLE_TEXT); setOutputAudioUrl(null); setIsOutputPlaying(false); setOutputDuration(0); setOutputCurrentTime(0); setVoiceId(null); };

  const STEPS = [
    { n: 1, label: 'Choose voice' },
    { n: 2, label: 'Clone voice' },
    { n: 3, label: 'Generate speech' },
    { n: 4, label: 'Your audio' },
  ];

  return (
    <LandingLayout>
      <Helmet>
        <title>AI Voice Cloning Online | ORYN Engine</title>
        <meta name="description" content="Try AI voice cloning in your browser. Upload or record an authorized voice sample, generate English speech in the free demo, and learn how cloning works, its limits and responsible use." />
        <link rel="canonical" href="https://www.orynengine.com/voice-clone" />
        <meta property="og:title" content="AI Voice Cloning Online | ORYN Engine" />
        <meta property="og:description" content="Try AI voice cloning with an authorized voice sample. Learn how it works, recording tips, limitations and responsible use." />
        <meta property="og:url" content="https://www.orynengine.com/voice-clone" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AI Voice Cloning Online | ORYN Engine" />
        <meta name="twitter:description" content="Try AI voice cloning with an authorized voice sample, directly in your browser." />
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

      {/* ── Hero ── */}
      <section className="pt-14 pb-6 px-6 bg-slate-50 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-100/60 border border-blue-200/50 text-[12px] font-semibold text-blue-700 mb-5">
            <Sparkles size={12} />
            Try Free — No Login Required
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            AI Voice Cloning Online
          </h1>
          <p className="mt-4 text-[15px] text-slate-600 leading-relaxed max-w-xl mx-auto">
            Upload or record a voice sample you are authorized to use, or pick a synthetic sample voice, then enter your text and preview the result. Try voice cloning using the languages available in the public demonstration. Additional supported languages and usage limits are available within the full workspace.
          </p>
        </div>
      </section>

      {/* ── Interactive Demo ── */}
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
                    <Mic2 size={16} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold text-slate-900">Configure Voice</h2>
                    <p className="text-[11px] text-slate-500">Select a voice source and enter your text</p>
                  </div>
                </div>

                {/* Voice Selection */}
                <div ref={voiceCardsRef} className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[11px] font-bold">1</span>
                    <span className="text-[12px] font-semibold text-slate-700">Pick a voice</span>
                  </div>
                  <div className="flex gap-1 bg-slate-100/80 rounded-xl p-1 mb-3">
                    {[
                      { key: 'samples', label: 'Samples', icon: <AudioWaveform size={13} /> },
                      { key: 'upload', label: 'Upload', icon: <Upload size={13} /> },
                      { key: 'record', label: 'Record', icon: <Mic size={13} /> },
                    ].map((tab) => (
                      <button key={tab.key} onClick={() => setVoiceTab(tab.key)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-[12px] font-semibold transition-all duration-200 ${voiceTab === tab.key ? 'bg-white text-slate-900 shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-slate-500 hover:text-slate-700'}`}>
                        {tab.icon} {tab.label}
                      </button>
                    ))}
                  </div>

                  {voiceTab === 'samples' && (
                    <div className="grid grid-cols-3 gap-2.5">
                      {SAMPLE_VOICES.map((voice) => (
                        <button key={voice.id} onClick={() => selectSample(voice.id)}
                          className={`relative p-4 rounded-xl border-2 text-left transition-all duration-200 cursor-pointer ${selectedSample === voice.id ? 'border-blue-600 bg-gradient-to-b from-blue-50 to-white shadow-[0_4px_16px_rgba(37,99,235,0.25),inset_0_1px_0_rgba(255,255,255,0.8)] -translate-y-0.5' : 'border-slate-200 bg-gradient-to-b from-white to-slate-50 shadow-[0_2px_8px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[0_1px_4px_rgba(0,0,0,0.1)]'}`}>
                          <div
                            onClick={(e) => togglePreview(voice.id, e)}
                            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-100 hover:bg-blue-100 flex items-center justify-center transition-colors z-10"
                          >
                            {previewingVoice === voice.id ? <Pause size={13} className="text-blue-600" /> : <Play size={13} className="text-slate-500" />}
                          </div>
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${voice.color} flex items-center justify-center mb-2 shadow-sm`}>
                            <span className="text-white text-[14px] font-bold">{voice.name[0]}</span>
                          </div>
                          <p className="text-[13px] font-bold text-slate-900">{voice.name}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{voice.desc}</p>
                          <span className="inline-block mt-1.5 text-[10px] font-medium text-slate-400 bg-slate-100 rounded-md px-1.5 py-0.5">{voice.tag}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {voiceTab === 'upload' && (
                    <>
                      <div onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) validateAndSetFile(f); }} onDragOver={(e) => e.preventDefault()} onClick={() => fileInputRef.current?.click()}
                        className={`relative border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 group ${file && fileName !== 'recording.webm' ? 'border-blue-200/80 bg-gradient-to-br from-blue-50/50 to-indigo-50/30 p-4' : 'border-slate-200/80 hover:border-blue-300/80 hover:bg-gradient-to-br hover:from-blue-50/40 hover:to-violet-50/20 p-6'}`}>
                        <input type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" ref={fileInputRef} onChange={(e) => { const f = e.target.files?.[0]; if (f) validateAndSetFile(f); }} className="hidden" />
                        {file && fileName !== 'recording.webm' ? (
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center shadow-sm"><AudioWaveform size={18} className="text-blue-600" /></div>
                            <div><p className="text-[13px] font-semibold text-slate-900">{fileName}</p><p className="text-[11px] text-slate-400 mt-0.5">{audioDuration} · Click to change</p></div>
                          </div>
                        ) : (
                          <>
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-100/60 flex items-center justify-center mb-2 group-hover:scale-110 transition-all duration-300"><Upload size={20} className="text-blue-500" /></div>
                            <p className="text-[13px] font-semibold text-slate-700">Drop audio here or <span className="text-blue-600">browse</span></p>
                            <p className="text-[11px] text-slate-400 mt-1">MP3 or WAV, max 2 min, 25 MB</p>
                          </>
                        )}
                      </div>
                      {file && audioPreviewUrl && fileName !== 'recording.webm' && (
                        <div className="mt-3 bg-gradient-to-r from-slate-50/80 to-blue-50/40 rounded-xl px-3 py-2.5 flex items-center gap-2.5 border border-slate-100/60">
                          <button onClick={(e) => { e.stopPropagation(); toggleSourcePlay(); }} className="w-9 h-9 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.35)] hover:scale-105 transition-all duration-200 shrink-0">
                            {isSourcePlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-[2px] h-6 overflow-hidden">
                              {waveHeights.map((h, i) => <div key={i} className={`rounded-full transition-all duration-150 ${(sourceDuration ? i / waveHeights.length < sourceCurrentTime / sourceDuration : false) ? 'bg-blue-500' : 'bg-slate-300'}`} style={{ width: '2.5px', height: `${h * 0.85}px` }} />)}
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium tabular-nums shrink-0">{formatTime(sourceCurrentTime)}/{formatTime(sourceDuration)}</span>
                          <audio ref={sourceAudioRef} src={audioPreviewUrl} preload="metadata"
                            onLoadedMetadata={(e) => { const dur = e.target.duration; if (isFinite(dur)) { setSourceDuration(dur); setAudioDuration(formatTime(dur)); } }}
                            onTimeUpdate={(e) => setSourceCurrentTime(e.target.currentTime)}
                            onPause={() => setIsSourcePlaying(false)} onPlay={() => setIsSourcePlaying(true)} onEnded={() => setIsSourcePlaying(false)} />
                        </div>
                      )}
                    </>
                  )}
                  {voiceTab === 'record' && (
                    <>
                      {file && audioPreviewUrl && !isRecording ? (
                        <div className="border-2 border-blue-200 bg-blue-50/40 rounded-2xl p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
                              <Check size={16} className="text-white" strokeWidth={3} />
                            </div>
                            <div>
                              <p className="text-[13px] font-semibold text-slate-900">Voice Recorded</p>
                              <p className="text-[11px] text-slate-400">{audioDuration} captured</p>
                            </div>
                          </div>
                          <div className="bg-white rounded-xl px-3 py-2.5 flex items-center gap-2.5 border border-slate-100/60">
                            <button onClick={toggleSourcePlay} className="w-9 h-9 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.35)] hover:scale-105 transition-all duration-200 shrink-0">
                              {isSourcePlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
                            </button>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-[2px] h-6 overflow-hidden">
                                {waveHeights.map((h, i) => <div key={i} className={`rounded-full transition-all duration-150 ${(sourceDuration ? i / waveHeights.length < sourceCurrentTime / sourceDuration : false) ? 'bg-blue-500' : 'bg-slate-300'}`} style={{ width: '2.5px', height: `${h * 0.85}px` }} />)}
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium tabular-nums shrink-0">{formatTime(sourceCurrentTime)}/{formatTime(sourceDuration)}</span>
                            <audio ref={sourceAudioRef} src={audioPreviewUrl} preload="metadata"
                              onLoadedMetadata={(e) => { const dur = e.target.duration; if (isFinite(dur)) { setSourceDuration(dur); setAudioDuration(formatTime(dur)); } }}
                              onTimeUpdate={(e) => setSourceCurrentTime(e.target.currentTime)}
                              onPause={() => setIsSourcePlaying(false)} onPlay={() => setIsSourcePlaying(true)} onEnded={() => setIsSourcePlaying(false)} />
                          </div>
                          <button onClick={() => { setFile(null); setAudioPreviewUrl(null); setFileName(''); }} className="mt-2.5 w-full py-2 rounded-xl text-[12px] font-semibold text-slate-500 hover:text-slate-700 hover:bg-white/60 transition-all duration-200">Record Again</button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-slate-200/80 rounded-2xl p-6 flex flex-col items-center justify-center">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2 transition-all duration-200 ${isRecording ? 'bg-red-100 animate-pulse shadow-[0_0_24px_rgba(239,68,68,0.2)]' : 'bg-slate-100/80'}`}>
                            <Mic size={20} className={isRecording ? 'text-red-500' : 'text-slate-400'} />
                          </div>
                          <p className="text-[13px] font-semibold text-slate-700 mb-1">{isRecording ? 'Recording...' : 'Record your voice'}</p>
                          <p className="text-[11px] text-slate-400 mb-3">Speak clearly for up to 2 minutes</p>
                          {!isRecording ? (
                            <button onClick={startRecording} className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[12px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:-translate-y-0.5 transition-all duration-200">Start Recording</button>
                          ) : (
                            <button onClick={stopRecording} className="px-5 py-2 rounded-xl bg-red-500 text-white text-[12px] font-semibold shadow-[0_4px_14px_rgba(239,68,68,0.3)] hover:bg-red-600 transition-all duration-200">Stop Recording</button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {voiceTab !== 'samples' && (
                  <label className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50/60 p-3 text-[12px] leading-relaxed text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentGiven}
                      onChange={(e) => setConsentGiven(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                    />
                    <span>I confirm this is my own voice, or I have the speaker&apos;s explicit permission to clone it. I will not use the result for impersonation, fraud or misleading content.</span>
                  </label>
                )}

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
                  onClick={() => {
                    if (!voiceReady) return;
                    if (!cloneComplete) { handleClone(true); return; }
                    if (!generateComplete) { handleGenerate(); return; }
                  }}
                  disabled={!voiceReady || isCloning || isGenerating || generateComplete}
                  className={`w-full py-3.5 rounded-xl text-white text-[14px] font-semibold transition-all duration-200 ${
                    !voiceReady || isCloning || isGenerating || generateComplete
                      ? 'bg-slate-300 opacity-50 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:shadow-[0_8px_28px_rgba(37,99,235,0.45)] hover:-translate-y-0.5 active:scale-[0.98]'
                  }`}>
                  <span className="flex items-center justify-center gap-2">
                    <Sparkles size={15} />
                    {!voiceReady ? 'Select a voice first' : isCloning ? 'Processing...' : !cloneComplete ? 'Clone & Generate' : isGenerating ? 'Generating...' : generateComplete ? 'Generated!' : 'Generate Speech'}
                  </span>
                </button>
              </div>

              {/* ── RIGHT: Output Panel (Dark) ── */}
              <div ref={outputPanelRef} className="p-6 sm:p-7 bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 flex flex-col relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />

                <div className="relative flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                    <AudioWaveform size={16} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold text-white">Output</h2>
                    <p className="text-[11px] text-blue-200/70">Generated audio preview</p>
                  </div>
                </div>

                {!generateComplete && !isCloning && !isGenerating ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="flex items-center gap-[3px] h-16 mb-6 opacity-25">
                      {waveHeights.map((h, i) => <div key={i} className="rounded-full bg-white" style={{ width: '3px', height: `${h * 1.2}px` }} />)}
                    </div>
                    <p className="text-[15px] font-semibold text-white/60 mb-2">Waiting for input</p>
                    <p className="text-[12px] text-blue-200/50 max-w-[260px]">
                      {!voiceReady ? 'Pick a voice and enter text to get started' : 'Hit "Clone & Generate" to create your audio'}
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
                ) : (isCloning || isGenerating) && !generateComplete ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="flex items-center gap-[3px] h-16 mb-6">
                      {waveHeights.map((h, i) => (
                        <div key={i} className="rounded-full bg-white animate-pulse" style={{ width: '3px', height: `${h * 1.2}px`, animationDelay: `${i * 30}ms`, opacity: 0.5 }} />
                      ))}
                    </div>
                    <p className="text-[16px] font-bold text-white mb-1">{isCloning ? 'Cloning Voice...' : 'Generating Speech...'}</p>
                    <p className="text-[12px] text-blue-200/60 mb-5">{isCloning ? cloneStatus : generateStatus}</p>
                    <div className="w-full max-w-[280px]">
                      <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-white rounded-full transition-all duration-700 ease-out"
                          style={{ width: `${isCloning ? cloneProgress : generateProgress}%` }} />
                      </div>
                      <p className="text-[12px] text-white font-semibold mt-2 tabular-nums">{isCloning ? cloneProgress : generateProgress}%</p>
                    </div>
                  </div>
                ) : (
                  <div ref={outputRef} className="relative flex-1 flex flex-col animate-[slideUp_0.4s_ease-out]">
                    <audio
                      ref={outputAudioRef}
                      src={outputAudioUrl}
                      onLoadedMetadata={(e) => setOutputDuration(e.target.duration)}
                      onTimeUpdate={(e) => setOutputCurrentTime(e.target.currentTime)}
                      onPlay={() => setIsOutputPlaying(true)}
                      onPause={() => setIsOutputPlaying(false)}
                      onEnded={() => setIsOutputPlaying(false)}
                    />
                    <div className="bg-white/10 rounded-xl px-4 py-5 border border-white/10 backdrop-blur-sm mb-5">
                      <div className="flex items-center gap-3">
                        <button onClick={toggleOutputPlayback} className="w-12 h-12 flex items-center justify-center rounded-full bg-white text-blue-600 shadow-[0_4px_20px_rgba(255,255,255,0.25)] shrink-0 hover:scale-105 active:scale-95 transition-transform">
                          {isOutputPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-[2px] h-10 overflow-hidden">
                            {waveHeights.map((h, i) => {
                              const progress = outputDuration > 0 ? outputCurrentTime / outputDuration : 0;
                              const barProgress = i / waveHeights.length;
                              return <div key={i} className={`rounded-full transition-colors duration-150 ${barProgress <= progress ? 'bg-white' : 'bg-white/30'}`} style={{ width: '3px', height: `${h * 1.3}px` }} />;
                            })}
                          </div>
                        </div>
                        <span className="text-[12px] text-white/60 font-medium tabular-nums shrink-0">
                          {Math.floor(outputCurrentTime / 60)}:{String(Math.floor(outputCurrentTime % 60)).padStart(2, '0')} / {Math.floor(outputDuration / 60)}:{String(Math.floor(outputDuration % 60)).padStart(2, '0')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 mb-5 px-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-blue-200/50">Voice:</span>
                        <span className="text-[11px] font-semibold text-white/80">{selectedSample ? SAMPLE_VOICES.find(v => v.id === selectedSample)?.name : fileName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-blue-200/50">Format:</span>
                        <span className="text-[11px] font-semibold text-white/80">WAV</span>
                      </div>
                      <div className="flex items-center gap-2 ml-auto">
                        <span className="text-[11px] text-blue-200/50">Free uses left:</span>
                        <span className="text-[11px] font-semibold text-emerald-300">{guestUsageLeft('clone')}</span>
                      </div>
                    </div>

                    <div className="mt-auto space-y-2.5">
                      <button onClick={() => { savePendingDownload(outputAudioUrl, 'clone', { title: text?.slice(0, 60) || 'Voice Clone Output', voice: selectedSample }); setShowLoginModal(true); }} className="w-full py-3.5 rounded-xl bg-white text-blue-700 text-[14px] font-bold shadow-[0_4px_20px_rgba(255,255,255,0.2)] hover:shadow-[0_8px_32px_rgba(255,255,255,0.3)] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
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

      {/* ── CTA ── */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Ready for the Full Experience?</h2>
          <p className="text-[15px] text-slate-600 mb-8">Sign up to save voice profiles, download audio, and manage your projects.</p>
          <Link ref={ctaBtnRef} to="/register" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:-translate-y-0.5 transition-all duration-200">
            Get Started Free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* ── Supported Languages and Limits (from src/config/productSpecs.js) ── */}
      <section className="py-16 px-6 bg-gradient-to-br from-slate-50 to-blue-50/40">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 mb-6 text-center">Supported Languages and Limits</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm">
              <h3 className="text-[15px] font-bold text-slate-900 mb-3">Public demonstration</h3>
              <ul className="space-y-2 text-[13.5px] text-slate-600 leading-relaxed">
                <li>Output language: {listNames(DEMO_LANGS)}</li>
                <li>Reference audio: {listNames(VOICE_CLONE.inputFormats)} upload or in-browser recording, up to {formatSeconds(VOICE_CLONE.maxReferenceSeconds)} and {VOICE_CLONE.maxUploadMB} MB</li>
                <li>Script length: up to {VOICE_CLONE.maxCharsDemo} characters</li>
                <li>Usage: {GUEST_DAILY_LIMITS.clone} generations per day in this browser</li>
                <li>Output: preview only ({VOICE_CLONE.outputFormat} audio); download requires an account</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm">
              <h3 className="text-[15px] font-bold text-slate-900 mb-3">Registered workspace</h3>
              <ul className="space-y-2 text-[13.5px] text-slate-600 leading-relaxed">
                <li>Output languages ({REGISTERED_LANGS.length}): {listNames(REGISTERED_LANGS)}</li>
                <li>Reference audio: same format and size limits as the demo</li>
                <li>Script length: up to {VOICE_CLONE.maxCharsRegistered} characters per generation</li>
                <li>Voice profiles and generated clips are saved to your project history</li>
                <li>Download: {VOICE_CLONE.outputFormat} audio</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">How voice cloning works</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-6">ORYN Engine processes an authorized voice recording to generate speech with similar vocal characteristics. The result depends on the quality of the reference recording, pronunciation, supported language and synthesis model.</p>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-8">In practice there are three steps. Your reference recording is uploaded to ORYN&apos;s processing server and cleaned. A voice profile is built from it. Your script is then synthesized with that profile and returned as a WAV file you can preview. In our own test on 18 December 2026, with a 17-second synthetic reference, uploading took about 3 seconds, building the profile about 5 seconds, and generating one sentence about 46 seconds. Times vary with script length, language and server load.</p>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 mb-10">
            <h3 className="text-[15px] font-semibold text-slate-800 mb-1">Real example</h3>
            <p className="text-[12.5px] text-slate-500 mb-4">Both clips are genuine outputs from the ORYN backend. The reference is synthetic, so no real person&apos;s voice was cloned.</p>
            <p className="text-[12.5px] font-medium text-slate-700 mb-1">{EVIDENCE_SAMPLES.cloneReference.label}</p>
            <audio controls preload="none" src={EVIDENCE_SAMPLES.cloneReference.src} className="w-full mb-4" />
            <p className="text-[12.5px] font-medium text-slate-700 mb-1">Cloned output: &ldquo;{EVIDENCE_SAMPLES.cloneOutput.text}&rdquo;</p>
            <audio controls preload="none" src={EVIDENCE_SAMPLES.cloneOutput.src} className="w-full" />
          </div>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Recording recommendations</h2>
          <ul className="list-disc pl-5 space-y-2 text-[14.5px] text-slate-600 leading-[1.8] mb-10">
            <li>Use a recording with one clearly audible speaker.</li>
            <li>Minimize background music and environmental noise.</li>
            <li>Avoid recordings containing overlapping conversations.</li>
            <li>Use a recording that you own or have permission to use.</li>
            <li>Preview the generated audio before using it in a published project.</li>
          </ul>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Limitations</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8] mb-10">Voice cloning does not guarantee an exact reproduction of a person&apos;s voice. Generated speech may contain differences in pronunciation, pacing, tone and emotional expression. Names, abbreviations and mixed-language sentences are the most common sources of errors, so listen to the full clip before you use it.</p>

          <h2 className="text-xl font-bold text-slate-900 mb-4">Responsible use</h2>
          <p className="text-[14.5px] text-slate-600 leading-[1.8]">Only upload your own voice or recordings for which you have explicit permission. Do not use generated voices for impersonation, fraud, harassment or misleading representations. When you upload or record a sample, the demo asks you to confirm that you have this permission before it is processed. Read the <Link to="/blog/voice-cloning-ethics-legal-guide" className="text-blue-600 hover:underline">voice cloning ethics guide</Link> and our <Link to="/terms" className="text-blue-600 hover:underline">Terms of Use</Link> for more detail.</p>
        </div>
      </section>

      {/* ── Use Cases ── */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Use Cases for AI Voice Cloning</h2>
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

      {/* ── Explore More Tools ── */}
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
        </div>
      </section>

      {/* ── FAQ ── */}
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
                    {guideStep === 0 ? 'Select a voice first' : guideStep < GUIDE_STEPS.length - 1 ? 'Next' : 'Got it!'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Login Modal ── */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowLoginModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-white rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.15)] p-6 sm:p-8 animate-[slideUp_0.3s_ease-out]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">Sign Up to Download</h2>
              <button onClick={() => setShowLoginModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"><X size={18} /></button>
            </div>
            <p className="text-[13px] text-slate-500 mb-5">Create a free account to download your generated audio and unlock the full voice studio.</p>
            <div className="space-y-2.5 mb-6">
              {['Download generated audio files', 'Save voice profiles to your library', `Choose from ${REGISTERED_LANGS.length} output languages`, 'Manage your projects'].map((b) => (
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
