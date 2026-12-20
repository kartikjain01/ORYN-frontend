import { useRef, useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { Play, Pause, Upload, Download, HelpCircle, MessageSquare, Globe, FolderOpen, MoreVertical, RotateCcw, X, Check, ChevronDown, Copy, FileText, Mic, Trash2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { createProject, getProjectsByType, deleteProject } from '../lib/db';
import { gradioCall, gradioUpload, downloadName } from '../lib/api';

const HF_SPACE = import.meta.env.VITE_HF_STT_SPACE || 'https://kartikjain12345-oryn-caption-engine.hf.space';

const LANGUAGES = [
  { id: 'auto', name: 'Auto Detect' },
  { id: 'en', name: 'English' },
  { id: 'hi', name: 'Hindi' },
  { id: 'es', name: 'Spanish' },
  { id: 'fr', name: 'French' },
  { id: 'de', name: 'German' },
  { id: 'it', name: 'Italian' },
  { id: 'pt', name: 'Portuguese' },
  { id: 'pl', name: 'Polish' },
  { id: 'tr', name: 'Turkish' },
  { id: 'ru', name: 'Russian' },
  { id: 'nl', name: 'Dutch' },
  { id: 'cs', name: 'Czech' },
  { id: 'ar', name: 'Arabic' },
  { id: 'zh-cn', name: 'Chinese' },
  { id: 'ja', name: 'Japanese' },
  { id: 'ko', name: 'Korean' },
  { id: 'ta', name: 'Tamil' },
  { id: 'te', name: 'Telugu' },
  { id: 'bn', name: 'Bengali' },
  { id: 'mr', name: 'Marathi' },
  { id: 'gu', name: 'Gujarati' },
  { id: 'kn', name: 'Kannada' },
  { id: 'ml', name: 'Malayalam' },
  { id: 'pa', name: 'Punjabi' },
  { id: 'ur', name: 'Urdu' },
];

export default function SpeechToTextPage() {
  const navigate = useNavigate();
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [processingTime, setProcessingTime] = useState(0);
  const [transcriptionError, setTranscriptionError] = useState('');

  const [selectedLanguage, setSelectedLanguage] = useState('auto');
  const [langOpen, setLangOpen] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const [toast, setToast] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [sessionFiles, setSessionFiles] = useState([]);
  const [loadingSf, setLoadingSf] = useState(true);
  const [sfMenuIdx, setSfMenuIdx] = useState(null);
  const sfMenuRef = useRef(null);
  const exportRef = useRef(null);
  const outputRef = useRef(null);

  const fileInputRef = useRef(null);
  const audioRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const [waveHeights] = useState(() => Array.from({ length: 120 }, () => Math.random() * 20 + 6));

  const showToast = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); }, []);

  useEffect(() => {
    const h = (e) => {
      setLangOpen(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setShowExportMenu(false);
    };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, []);

  useEffect(() => {
    getProjectsByType('stt').then(rows => {
      const files = rows.map(r => ({
        id: r.id,
        name: r.title || 'transcription',
        url: r.output_url,
        text: r.title?.slice(0, 40) || 'STT Output',
        language: r.metadata?.language || '',
        timestamp: new Date(r.created_at).getTime(),
        fromDb: true,
      }));
      setSessionFiles(files);
      setLoadingSf(false);
    }).catch(() => setLoadingSf(false));
  }, []);

  useEffect(() => {
    if (transcript && outputRef.current) {
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
    }
  }, [transcript]);

  const handleFileSelect = (file) => {
    if (!file || !file.type.startsWith('audio/')) {
      showToast('Please upload an audio file');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      showToast('File too large. Max 100 MB.');
      return;
    }
    const a = new Audio();
    a.src = URL.createObjectURL(file);
    const setFile = (url) => {
      setAudioFile(file);
      setAudioUrl(url);
      setTranscript('');
      setDetectedLang('');
      setConfidence(0);
      setProcessingTime(0);
      setTranscriptionError('');
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
      setDuration(0);
    };
    a.addEventListener('loadedmetadata', () => {
      if (isFinite(a.duration) && a.duration > 300) {
        showToast('Audio too long. Maximum duration is 5 minutes.');
        URL.revokeObjectURL(a.src);
        return;
      }
      setFile(a.src);
    });
    a.addEventListener('error', () => setFile(URL.createObjectURL(file)));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
      if (isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isFinite(audio.duration) && audio.duration > 0) {
      if (duration === 0) setDuration(audio.duration);
      setProgress((audio.currentTime / audio.duration) * 100);
    }
    setCurrentTime(audio.currentTime);
  };

  const formatTime = t => {
    if (!t) return '0:00';
    return `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;
  };

  const timeAgo = ts => {
    const diff = Math.floor((Date.now() - ts) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const handleTranscribe = async () => {
    if (isTranscribing || !audioFile) return;
    setIsTranscribing(true);
    setTranscript('');
    setTranscriptionError('');

    try {
      const uploaded = await gradioUpload(HF_SPACE, audioFile);

      const { data: { user } } = await supabase.auth.getUser();
      const userId = user?.id || 'anonymous';

      const resultData = await gradioCall(HF_SPACE, 'transcribe', [
        uploaded, selectedLanguage, userId,
      ]);

      const transcriptText = resultData[0];
      const info = JSON.parse(resultData[1]);

      if (!info.success) throw new Error('Transcription failed');

      setTranscript(transcriptText);
      setDetectedLang(info.language || '');
      setConfidence(info.confidence || 0);
      setProcessingTime(info.processing_time || 0);

      let projectId = null;
      try {
        const proj = await createProject({
          title: transcriptText.slice(0, 60) || 'STT Output',
          type: 'stt',
          outputUrl: info.text_url || null,
          metadata: { language: info.language, confidence: info.confidence, processingTime: info.processing_time },
        });
        projectId = proj?.id || null;
      } catch (err) { console.error('createProject failed:', err); }

      setSessionFiles(prev => [{
        id: projectId,
        name: audioFile?.name || 'transcription',
        text: transcriptText.slice(0, 40),
        language: info.language || '',
        url: info.text_url || '',
        timestamp: Date.now(),
        fromDb: !!projectId,
      }, ...prev]);

    } catch (error) {
      console.error('Transcription failed:', error);
      setTranscriptionError(error.message || 'Transcription failed. Please try again.');
      showToast(error.message || 'Transcription failed');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopy = async () => {
    if (!transcript) return;
    try {
      await navigator.clipboard.writeText(transcript);
      showToast('Copied to clipboard');
    } catch {
      showToast('Failed to copy');
    }
  };

  const handleDownload = () => {
    if (!transcript) return;
    const blob = new Blob([transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadName('stt', audioFile?.name, 'txt');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setAudioFile(null);
    setAudioUrl('');
    setTranscript('');
    setDetectedLang('');
    setConfidence(0);
    setProcessingTime(0);
    setTranscriptionError('');
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
  };

  const handleSfOpen = (sf) => { navigate(sf.id ? `/projects?highlight=${sf.id}` : '/projects'); setSfMenuIdx(null); };

  const handleSfDownload = async (sf) => {
    if (!sf.url) return;
    try {
      const res = await fetch(sf.url);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName('stt', sf.name || sf.text?.slice(0, 30), 'txt');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { /* silent */ }
    setSfMenuIdx(null);
  };

  const handleSfDelete = async (sf) => {
    if (!sf.id) { setSessionFiles(prev => prev.filter(f => f !== sf)); setSfMenuIdx(null); return; }
    try {
      await deleteProject(sf.id);
      setSessionFiles(prev => prev.filter(f => f.id !== sf.id));
      showToast('Transcription deleted');
    } catch { showToast('Failed to delete'); }
    setSfMenuIdx(null);
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) { showToast('Please write your feedback'); return; }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from('feedbacks').insert({
        tool: 'stt',
        rating: feedbackRating,
        message: feedbackText.trim(),
        user_id: session?.user?.id || null,
      });
      setFeedbackSent(true);
      setFeedbackText('');
      setFeedbackRating(5);
      setTimeout(() => { setShowFeedbackModal(false); setFeedbackSent(false); }, 1500);
    } catch {
      showToast('Failed to send feedback');
    }
  };

  const currentStep = !audioFile ? 1 : !selectedLanguage ? 2 : !transcript ? 3 : 4;

  return (
    <main className="flex-1 overflow-y-auto">
      <Helmet>
        <title>Speech to Text — ORYN Engine</title>
        <meta name="description" content="Transcribe audio to text with ORYN Engine. Supports 99+ languages with auto-detection, powered by Whisper AI." />
        <link rel="canonical" href="https://www.orynengine.com/speech-to-text" />
      </Helmet>
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-lg animate-[fadeIn_0.2s_ease]">
          {toast}
        </div>
      )}
      <div className="relative min-h-screen p-4 sm:p-6 lg:p-8 space-y-5 overflow-x-hidden" style={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #f8fafc 40%, #f5f0ff 100%)' }}>
        {/* Decorative floating orbs */}
        <div className="pointer-events-none absolute -top-20 -right-20 w-[400px] h-[400px] rounded-full bg-gradient-to-br from-blue-200/30 to-indigo-300/20 blur-[80px] animate-breathe" />
        <div className="pointer-events-none absolute top-[60%] -left-32 w-[300px] h-[300px] rounded-full bg-gradient-to-tr from-blue-200/25 to-indigo-200/15 blur-[70px] animate-breathe" style={{ animationDelay: '1.2s' }} />
        <div className="pointer-events-none absolute bottom-0 right-[20%] w-[250px] h-[250px] rounded-full bg-gradient-to-t from-blue-100/20 to-indigo-100/10 blur-[60px] animate-breathe" style={{ animationDelay: '2.5s' }} />

        {/* Page heading */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h1 className="text-[22px] font-bold text-slate-800 tracking-tight">AI Speech to Text</h1>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowHelpModal(true)} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-[12px] font-semibold text-blue-600 bg-white/80 backdrop-blur-sm border border-white/90 shadow-[0_2px_8px_rgba(37,99,235,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(37,99,235,0.15),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200">
              <HelpCircle size={14} />
              Help
            </button>
            <button onClick={() => setShowFeedbackModal(true)} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-[12px] font-semibold text-blue-600 bg-white/80 backdrop-blur-sm border border-white/90 shadow-[0_2px_8px_rgba(37,99,235,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(37,99,235,0.15),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200">
              <MessageSquare size={14} />
              Feedback
            </button>
          </div>
        </div>

        {/* Workflow Steps — Glass bar */}
        <div className="relative bg-white/60 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_4px_24px_rgba(0,0,0,0.04),0_0_0_1px_rgba(255,255,255,0.6)_inset] px-3 sm:px-6 py-3 sm:py-4 overflow-hidden">
          <div className="absolute inset-0 opacity-[0.025] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #3b82f6 0.5px, transparent 0)', backgroundSize: '20px 20px' }} />
          <div className="flex items-center justify-between flex-1">
            {[
              { n: 1, label: 'Upload audio' },
              { n: 2, label: 'Select language' },
              { n: 3, label: 'Transcribe' },
              { n: 4, label: 'Download' },
            ].map((step, idx) => {
              const isCurrent = currentStep === step.n;
              const isDone = currentStep > step.n;
              return (
                <div key={step.n} className="flex items-center gap-2 flex-1">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-all duration-300 ${
                      isDone
                        ? 'bg-emerald-100 text-emerald-600 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                        : isCurrent
                        ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_4px_14px_rgba(37,99,235,0.4)]'
                        : 'bg-slate-100/80 text-slate-400'
                    }`}>
                      {isDone ? (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : step.n}
                    </div>
                    <span className={`text-[13px] font-medium whitespace-nowrap transition-colors hidden sm:inline ${
                      isDone ? 'text-emerald-700' : isCurrent ? 'text-slate-900' : 'text-slate-400'
                    }`}>{step.label}</span>
                  </div>
                  {idx < 3 && (
                    <div className={`flex-1 h-[2px] rounded-full mx-1.5 sm:mx-3 transition-colors duration-500 ${
                      isDone ? 'bg-emerald-300' : 'bg-slate-300'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Main 2x2 Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Top Left: Audio Source + Settings */}
          <div className={`relative z-10 bg-white/70 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_48px_rgba(37,99,235,0.08)] transition-all duration-300 overflow-visible ${!transcript ? 'min-h-[380px]' : ''}`}>
            <div className="absolute top-0 left-6 right-6 h-[3px] rounded-b-full bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-600 opacity-80" />
            <div className="px-5 pt-5 pb-0">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-200/40 flex items-center justify-center">
                    <Mic size={15} className="text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-[15px] font-bold text-slate-900">Audio Source</h2>
                    {audioFile && <p className="text-[11px] text-blue-500 font-medium">{audioFile.name} · {formatTime(duration)}</p>}
                  </div>
                </div>
                {transcript && (
                  <button onClick={handleReset} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-semibold text-blue-600 bg-white/80 backdrop-blur-sm border border-white/90 shadow-[0_2px_8px_rgba(37,99,235,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(37,99,235,0.15),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200">
                    <RotateCcw size={12} />
                    New
                  </button>
                )}
              </div>
            </div>

            <input type="file" accept="audio/*" ref={fileInputRef} onChange={e => { if (e.target.files?.[0]) handleFileSelect(e.target.files[0]); }} className="hidden" />

            {!transcript && (
              <div className="px-5 pb-4">
                {!audioFile ? (
                  <div
                    onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 group p-6 ${
                      isDragging
                        ? 'border-blue-200/80 bg-gradient-to-br from-blue-50/50 to-indigo-50/30'
                        : 'border-slate-200/80 hover:border-blue-300/80 hover:bg-gradient-to-br hover:from-blue-50/40 hover:to-violet-50/20'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-100/60 flex items-center justify-center mb-3 group-hover:scale-110 transition-all duration-300">
                      <Upload size={20} className="text-blue-500" />
                    </div>
                    <p className="text-[13px] font-semibold text-slate-700">Drop audio here or <span className="text-blue-600">browse</span></p>
                    <p className="text-[11px] text-slate-400 mt-1">MP3, WAV, M4A, FLAC — max 100 MB</p>
                  </div>
                ) : (
                  <div className="flex items-center gap-3" onClick={() => fileInputRef.current?.click()}>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center shadow-sm cursor-pointer">
                      <Mic size={18} className="text-blue-600" />
                    </div>
                    <div className="cursor-pointer">
                      <p className="text-[13px] font-semibold text-slate-900">{audioFile.name}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{(audioFile.size / (1024 * 1024)).toFixed(1)} MB · Click to change</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Audio Player */}
            {audioFile && audioUrl && (
              <div className="mx-5 mb-4 bg-gradient-to-r from-slate-50/80 to-blue-50/40 backdrop-blur-sm rounded-xl px-3 py-2.5 flex items-center gap-2.5 border border-slate-100/60">
                <button onClick={togglePlay} className="w-9 h-9 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.35)] hover:scale-105 transition-all duration-200 shrink-0">
                  {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-[2px] h-6 overflow-hidden">
                    {waveHeights.map((h, i) => {
                      const active = i / waveHeights.length < progress / 100;
                      const hue = 210 + (i / waveHeights.length) * 50;
                      return (
                        <div key={i} onClick={() => { if (!audioRef.current || !duration) return; const t = (i / waveHeights.length) * duration; audioRef.current.currentTime = t; setCurrentTime(t); }}
                          className={`rounded-full cursor-pointer transition-all duration-150 ${active ? '' : 'bg-slate-300/60'}`}
                          style={{ width: '2px', height: `${h * 0.85}px`, ...(active ? { background: `hsl(${hue}, 65%, 52%)`, boxShadow: `0 0 4px hsla(${hue}, 65%, 52%, 0.3)` } : {}) }}
                        />
                      );
                    })}
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-medium tabular-nums shrink-0">{formatTime(currentTime)}/{formatTime(duration)}</span>
                <audio ref={audioRef} src={audioUrl} preload="metadata"
                  onLoadedMetadata={e => { if (isFinite(e.target.duration) && e.target.duration > 0) setDuration(e.target.duration); }}
                  onDurationChange={e => { if (isFinite(e.target.duration) && e.target.duration > 0) setDuration(e.target.duration); }}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={() => setIsPlaying(false)}
                  onPause={() => setIsPlaying(false)} onPlay={() => setIsPlaying(true)}
                />
              </div>
            )}

            {/* Language + Transcribe inside same card */}
            <div className="px-5 pb-5 space-y-4">
              <div className="border-t border-slate-100/60 pt-4">
                <div className="relative">
                  <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Language</label>
                  <button
                    onClick={e => { e.stopPropagation(); setLangOpen(o => !o); }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[13px] text-slate-800 font-semibold outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all duration-200 cursor-pointer flex items-center justify-between shadow-sm hover:border-slate-400"
                  >
                    <span>{LANGUAGES.find(l => l.id === selectedLanguage)?.name || 'Auto Detect'}</span>
                    <ChevronDown size={16} className={`text-slate-500 transition-transform duration-200 ${langOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {langOpen && (
                    <div className="absolute z-50 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.12)] overflow-hidden max-h-[280px] overflow-y-auto">
                      {LANGUAGES.map(l => (
                        <button key={l.id} onClick={e => { e.stopPropagation(); setSelectedLanguage(l.id); setLangOpen(false); }}
                          className={`w-full px-4 py-2.5 text-left text-[13px] font-semibold transition-colors duration-150 flex items-center gap-2.5 ${selectedLanguage === l.id ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-50'}`}>
                          {selectedLanguage === l.id && <Check size={13} className="text-blue-500" strokeWidth={3} />}
                          <span className={selectedLanguage !== l.id ? 'ml-[21px]' : ''}>{l.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleTranscribe}
                disabled={isTranscribing || !audioFile}
                className="w-full px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[13px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed transition-all duration-200"
              >
                {isTranscribing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Transcribing...
                  </span>
                ) : 'Transcribe Audio'}
              </button>

              {isTranscribing && (
                <div className="w-full h-1.5 bg-slate-200/60 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full animate-pulse" style={{ width: '60%' }} />
                </div>
              )}
            </div>
          </div>

          {/* Top Right: Transcription Output */}
          {transcript ? (
            <div ref={outputRef} className="relative bg-white/70 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_48px_rgba(37,99,235,0.08)] transition-all duration-300 animate-[slideUp_0.4s_ease-out]">
              <div className="absolute top-0 left-6 right-6 h-[3px] rounded-b-full bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-600 opacity-80" />
              <div className="px-5 pt-5 pb-3 border-b border-slate-100/60 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-200/40 flex items-center justify-center">
                    <FileText size={14} className="text-blue-600" />
                  </div>
                  <h2 className="text-[15px] font-bold text-slate-900">Transcription</h2>
                </div>
                <div ref={exportRef} className="relative">
                  <button
                    onClick={e => { e.stopPropagation(); setShowExportMenu(o => !o); }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-semibold text-blue-600 bg-white/80 backdrop-blur-sm border border-white/90 shadow-[0_2px_8px_rgba(37,99,235,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(37,99,235,0.15),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
                  >
                    <Download size={12} />
                    Export
                    <ChevronDown size={10} className={`transition-transform duration-200 ${showExportMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {showExportMenu && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-white/95 backdrop-blur-xl rounded-xl border border-slate-200/60 shadow-[0_12px_40px_rgba(0,0,0,0.12)] z-20 py-1.5">
                      <button onClick={() => { handleCopy(); setShowExportMenu(false); }} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <Copy size={13} className="text-blue-500" /> Copy to Clipboard
                      </button>
                      <button onClick={() => { handleDownload(); setShowExportMenu(false); }} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 transition">
                        <Download size={13} className="text-blue-500" /> Download .txt
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center gap-4 mb-4 flex-wrap">
                  {detectedLang && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400">Language:</span>
                      <span className="text-[11px] font-semibold text-slate-700">{detectedLang.toUpperCase()}</span>
                    </div>
                  )}
                  {confidence > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400">Confidence:</span>
                      <span className="text-[11px] font-semibold text-slate-700">{Math.round(confidence * 100)}%</span>
                    </div>
                  )}
                  {processingTime > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400">Time:</span>
                      <span className="text-[11px] font-semibold text-slate-700">{processingTime}s</span>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 max-h-[300px] overflow-y-auto">
                  <p className="text-[14px] text-slate-700 leading-relaxed whitespace-pre-wrap">{transcript}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative bg-white/70 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.06)] transition-all duration-300 min-h-[380px] flex flex-col items-center justify-center">
              <div className="absolute top-0 left-6 right-6 h-[3px] rounded-b-full bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-600 opacity-80" />
              <FileText size={32} className="text-slate-200 mb-3" />
              <p className="text-[13px] text-slate-400 font-medium">Transcription will appear here</p>
              <p className="text-[11px] text-slate-300 mt-1">Upload audio and click Transcribe</p>
            </div>
          )}

          {/* Bottom: Recent Transcriptions (full width) */}
          <div className="relative lg:col-span-2 bg-white/70 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_48px_rgba(37,99,235,0.08)] transition-all duration-300">
            <div className="absolute top-0 left-6 right-6 h-[3px] rounded-b-full bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-600 opacity-80" />
            <div className="px-5 pt-5 pb-3 border-b border-slate-100/60 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-200/40 flex items-center justify-center">
                <FolderOpen size={14} className="text-blue-600" />
              </div>
              <h2 className="text-[15px] font-bold text-slate-900">Recent Transcriptions</h2>
            </div>
            <div className="p-5">
              {loadingSf ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-50/30 border border-blue-100/20 animate-pulse">
                      <div className="w-8 h-8 rounded-lg bg-blue-100/50 shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-blue-100/50 rounded w-3/4" />
                        <div className="h-2.5 bg-blue-100/30 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : sessionFiles.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <FolderOpen size={28} className="text-slate-200 mb-2" />
                  <p className="text-[12px] text-slate-400">No transcriptions yet</p>
                  <p className="text-[10px] text-slate-300">Transcribed text will appear here</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {sessionFiles.map((sf, idx) => (
                    <div key={sf.id || idx} className="flex items-center gap-3 px-4 py-3 rounded-xl border bg-blue-50/60 border-blue-100/40 transition-all duration-200">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-blue-100">
                          <FileText size={13} className="text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-slate-700 truncate">{sf.text}...</p>
                          <p className="text-[10px] text-slate-400">{sf.language ? `${sf.language.toUpperCase()} · ` : ''}{timeAgo(sf.timestamp)}</p>
                        </div>
                      </div>
                      <div className="relative shrink-0" ref={sfMenuIdx === idx ? sfMenuRef : null}>
                        <button onClick={() => setSfMenuIdx(sfMenuIdx === idx ? null : idx)} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50/60 transition-all">
                          <MoreVertical size={14} />
                        </button>
                        {sfMenuIdx === idx && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setSfMenuIdx(null)} />
                            <div className="absolute right-0 bottom-8 w-36 bg-white rounded-xl border border-slate-200 shadow-xl shadow-slate-200/50 py-1.5 z-50">
                              <button onClick={() => handleSfOpen(sf)} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[12px] text-slate-600 hover:bg-slate-50 transition">
                                <Play size={13} /> Open
                              </button>
                              <button onClick={() => handleSfDownload(sf)} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[12px] text-slate-600 hover:bg-slate-50 transition">
                                <Download size={13} /> Download
                              </button>
                              <button onClick={() => handleSfDelete(sf)} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[12px] text-red-500 hover:bg-red-50 transition">
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Error state */}
          {transcriptionError && !transcript && (
            <div className="lg:col-span-2 rounded-2xl border border-red-200 bg-red-50/60 p-5">
              <p className="text-[13px] text-red-600 font-medium">{transcriptionError}</p>
            </div>
          )}
        </div>

        {/* Help Modal */}
        {showHelpModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setShowHelpModal(false)}>
            <div onClick={e => e.stopPropagation()} className="w-[92%] sm:w-[520px] max-h-[80vh] overflow-y-auto bg-white rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.15)] p-5 sm:p-8">
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Help & Guide</h2>
                <button onClick={() => setShowHelpModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-3 sm:space-y-4 text-[13px] sm:text-[14px] text-slate-600 leading-relaxed">
                <div className="p-3 sm:p-4 rounded-xl bg-blue-50/60 border border-blue-100/60">
                  <p className="font-semibold text-slate-800 mb-1">1. Upload Audio</p>
                  <p>Drag and drop an audio file or click to browse. Supports MP3, WAV, M4A, FLAC up to 100 MB.</p>
                </div>
                <div className="p-3 sm:p-4 rounded-xl bg-blue-50/60 border border-blue-100/60">
                  <p className="font-semibold text-slate-800 mb-1">2. Select Language</p>
                  <p>Choose the spoken language or use &quot;Auto Detect&quot; to let the AI identify it. 26 languages supported.</p>
                </div>
                <div className="p-3 sm:p-4 rounded-xl bg-blue-50/60 border border-blue-100/60">
                  <p className="font-semibold text-slate-800 mb-1">3. Transcribe & Download</p>
                  <p>Click &quot;Transcribe&quot; and wait for processing. Copy the text or download as a .txt file.</p>
                </div>
                <div className="p-3 sm:p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-semibold text-slate-800 mb-1">Need More Help?</p>
                  <p>Use the Suggestion Box on the landing page to reach us.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Feedback Modal */}
        {showFeedbackModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setShowFeedbackModal(false)}>
            <div onClick={e => e.stopPropagation()} className="w-[92%] sm:w-[420px] bg-white rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.15)] p-6 sm:p-8">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold text-slate-900">Share Your Feedback</h2>
                <button onClick={() => setShowFeedbackModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                  <X size={18} />
                </button>
              </div>
              {feedbackSent ? (
                <div className="py-8 text-center">
                  <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <p className="text-lg font-semibold text-slate-900">Thanks for your feedback!</p>
                </div>
              ) : (
                <>
                  <p className="text-[13px] text-slate-400 mb-5">Tell us about your experience using Speech to Text</p>
                  <div className="mb-5">
                    <p className="text-[13px] font-medium text-slate-600 mb-2">Rating</p>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button key={star} onClick={() => setFeedbackRating(star)} className={`text-2xl transition-all duration-200 ${feedbackRating >= star ? 'text-yellow-400 scale-110' : 'text-slate-200'}`}>
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mb-5">
                    <p className="text-[13px] font-medium text-slate-600 mb-2">Your Feedback</p>
                    <textarea
                      value={feedbackText}
                      onChange={e => setFeedbackText(e.target.value)}
                      placeholder="Tell us what you liked or what we can improve..."
                      className="w-full h-28 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-[14px] text-slate-700 placeholder-slate-400 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100/50 resize-none transition-all"
                    />
                  </div>
                  <button onClick={handleSubmitFeedback} className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[14px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.3)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.4)] transition-all duration-200">
                    Submit Feedback
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
