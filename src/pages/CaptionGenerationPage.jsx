import { useState, useRef, useEffect, useEffectEvent, useMemo, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, MessageSquare, Wrench } from 'lucide-react';
import { createProject, deleteProject, getProjectsByType, updateProjectOutput } from '../lib/db';
import { supabase } from '../supabaseClient';
import { downloadName, namedDownloadUrl } from '../lib/api';
import SettingsPanel from '../components/captions/SettingsPanel';
import StylesTab from '../components/captions/StylesTab';
import CustomiseTab from '../components/captions/CustomiseTab';
import TranscriptTab from '../components/captions/TranscriptTab';
import PreviewPanel from '../components/captions/PreviewPanel';
import CaptionOverlay from '../components/captions/CaptionOverlay';
import RecentFiles from '../components/captions/RecentFiles';
import { HelpDialog, FeedbackDialog, RegenerateDialog } from '../components/captions/CaptionDialogs';
import { usePlayer } from '../components/captions/usePlayer';
import { CAPABILITIES_LOADING, errorMessage, generate, loadCapabilities, newJobId, rerender, resumeGenerate, uploadVideo } from '../components/captions/captionApi';
import { forgetPending, packEditor, readPending, rememberPending, unpackEditor } from '../components/captions/savedProject';
import { changedIds, createRows, editsOf, timedWords, toSrt } from '../components/captions/transcriptModel';
import { groupWords } from '../components/captions/captionWords';
import { ACCEPTED_EXT, CAPTION_STYLES, DEFAULT_CUSTOM, getStyle, LIMITS, recommendedEngine, RERENDER_STAGE } from '../components/captions/captionConfig';
import '../styles/caption-generator.css';

const CAPTIONS_TEMPORARILY_UNAVAILABLE = false;
const PREVIEW_FONTS = 'https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Caveat:wght@400;700&family=JetBrains+Mono:wght@500&family=Lora:ital,wght@0,500;1,500&family=Montserrat:wght@700;800;900&family=Noto+Sans:wght@400;700;800&family=Noto+Sans+Devanagari:wght@400;700&family=Permanent+Marker&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Poppins:wght@700;800&family=Shadows+Into+Light&display=swap';
const NO_ROWS = [];

const fileFormat = row => row.metadata?.format || (/\.([a-z0-9]{2,4})(?:$|\?)/i.exec(row.output_url || '')?.[1] || 'mp4').toUpperCase();

const toSettings = ({ style, language, fps, custom, rotation }) => ({
  style, language, fps, rotation,
  position: custom.position,
  fontSize: custom.fontMode === 'manual' ? custom.fontSize : 0, // 0 = the backend's automatic, script-aware size
  maxWords: custom.maxWords ?? 0,                                // 0 = the preset's default
  textColor: custom.textColor, highlightColor: custom.highlightColor, fontName: custom.fontName,
});
const keyOf = settings => JSON.stringify({ ...settings, rotation: 0 });
const speechKeyOf = ({ language, engine }) => `${language}|${engine}`;

export default function CaptionGenerationPage() {
  const navigate = useNavigate();
  const [videoRef, player] = usePlayer();
  const [caps, setCaps] = useState(CAPABILITIES_LOADING);

  // Source video: { name, file, url }; file and url are null for a project opened from Recent Files
  const [source, setSource] = useState(null);
  const [rotation, setRotation] = useState(0);

  const [captionStyle, setCaptionStyle] = useState('bold_keyword_pop');
  const [language, setLanguage] = useState('auto');
  const [chosenEngine, setChosenEngine] = useState(null); // null = recommended for the language
  const [fps, setFps] = useState('source');
  const [custom, setCustom] = useState(DEFAULT_CUSTOM);

  const [stage, setStage] = useState(null); // null when idle
  const [stageText, setStageText] = useState(''); // the server's own description of the stage
  const [uploadFraction, setUploadFraction] = useState(0);
  const [failed, setFailed] = useState(''); // the error of the last attempt
  const [result, setResult] = useState(null);
  const [draft, setDraft] = useState(NO_ROWS); // the transcript being edited; result keeps the original and the rendered one
  const [editing, setEditing] = useState(false);
  const [rerendering, setRerendering] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const inFlight = useRef(false);
  const uploaded = useRef(null); // { file, path }: the server copy, reused by later renders
  const saved = useRef(null); // { key, row }: the Recent Files entry of the current captions
  const lostRender = useRef(false); // the connection dropped during the last re-render
  const newWords = useRef(0);
  const [pending, setPending] = useState(null); // a generation started before this page was reloaded

  const [sessionFiles, setSessionFiles] = useState([]);
  const [loadingSf, setLoadingSf] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(0);

  const showToast = useCallback(msg => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(''), 4000);
  }, []);

  const style = getStyle(captionStyle);
  // Without a manual choice: the engine the server used for this language, or the one it recommends.
  const engine = chosenEngine || (result?.renderedLanguage === language && result.engineUsed) || recommendedEngine(language);
  const maxBytes = Math.min(LIMITS.maxBytes, caps.maxFileSize || Infinity);
  const busy = stage !== null;

  const settings = useMemo(() => ({ ...toSettings({ style: captionStyle, language, fps, custom, rotation }), engine }),
    [captionStyle, language, engine, fps, custom, rotation]);
  const settingsKey = keyOf(settings);
  const speechKey = speechKeyOf(settings); // changing these needs a new transcription

  const timed = useMemo(() => timedWords(draft, result?.duration), [draft, result?.duration]);
  const changedRows = useMemo(() => changedIds(result?.rendered || NO_ROWS, draft), [result?.rendered, draft]);
  const edited = changedRows.size > 0;
  const needsSpeech = !!result && result.speechKey !== speechKey;
  const changed = !!result && (edited || result.settingsKey !== settingsKey);
  const showRendered = !!result && !changed;
  const videoSrc = showRendered ? result.videoUrl : source?.url || result?.videoUrl;

  const status = stage || (failed ? (result && !needsSpeech ? 'rerenderFailed' : 'error')
    : !result ? 'idle' : needsSpeech ? 'retranscribe' : changed ? 'changed' : result.updated ? 'updated' : 'done');
  const blocked = !!timed.problem || (!!result && !timed.words.length); // the server would refuse this transcript
  const currentStep = !source ? 1 : busy ? 3 : result ? 4 : 2;

  /* Display fonts for the live caption preview are only needed here, so they are
     loaded on demand instead of on every public page. */
  useEffect(() => {
    const id = 'caption-preview-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = PREVIEW_FONTS;
    document.head.appendChild(link);
  }, []);

  useEffect(() => { loadCapabilities().then(setCaps); }, []);
  const retryCapabilities = () => { setCaps(CAPABILITIES_LOADING); loadCapabilities().then(setCaps); };
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  useEffect(() => { const url = source?.url; return () => { if (url) URL.revokeObjectURL(url); }; }, [source]);

  useEffect(() => {
    getProjectsByType('captions').then(rows => {
      setSessionFiles(rows.map(r => ({
        key: r.id,
        id: r.id,
        url: r.output_url,
        name: r.title || 'Caption Output',
        format: fileFormat(r),
        style: r.metadata?.style,
        metadata: r.metadata,
        duration: r.duration_seconds || 0,
        timestamp: new Date(r.metadata?.modified_at || r.created_at).getTime(),
      })).sort((a, b) => b.timestamp - a.timestamp));
    }).catch(console.error).finally(() => setLoadingSf(false));
  }, []);

  const clearResult = () => {
    setResult(null);
    setDraft(NO_ROWS);
    setEditing(false);
    setFailed('');
    setConfirming(false);
    saved.current = null;
    lostRender.current = false;
    player.reset();
  };

  const handleFile = f => {
    if (!f || inFlight.current) return;
    if (!ACCEPTED_EXT.test(f.name) && !f.type.startsWith('video/')) { showToast('This is not a video file. Use an MP4, WebM, MOV or MKV video.'); return; }
    if (f.size > maxBytes) {
      showToast(`File too large (${(f.size / 1024 / 1024).toFixed(0)} MB). Max ${Math.round(maxBytes / 1024 / 1024)} MB.`);
      return;
    }
    const url = URL.createObjectURL(f);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    let settled = false;
    let timer = 0;
    const settle = () => { const first = !settled; settled = true; clearTimeout(timer); return first; };
    /* Some browsers cannot show some videos (e.g. iPhone HEVC in Chrome or Firefox). The server can read
       them and checks the length; the finished video plays everywhere. */
    const acceptWithoutPreview = () => {
      if (!settle()) return;
      URL.revokeObjectURL(url);
      if (inFlight.current) return;
      if (source && !source.file && result) {
        setSource(s => ({ ...s, file: f }));
        setFailed('');
        return;
      }
      clearResult();
      setSource({ name: f.name, file: f, url: null, noPreview: true });
      setRotation(0);
      showToast('Your browser cannot preview this video, but captions will work.');
    };
    v.onloadedmetadata = () => {
      if (!v.videoWidth && !(v.duration > LIMITS.maxSeconds)) { acceptWithoutPreview(); return; } // only the sound can be played
      if (!settle()) return;
      if (inFlight.current) { URL.revokeObjectURL(url); return; }
      if (isFinite(v.duration) && v.duration > LIMITS.maxSeconds) {
        showToast(`Video is too long (${Math.floor(v.duration / 60)}m ${Math.round(v.duration % 60)}s). Max 2 minutes.`);
        URL.revokeObjectURL(url);
        return;
      }
      // The original of an opened project, chosen again because the server no longer has it.
      if (source && !source.file && result && Math.abs(v.duration - result.duration) < 0.5) {
        setSource(s => ({ ...s, file: f, url }));
        setFailed('');
        showToast('Original video added. Your settings and edits are kept.');
        return;
      }
      clearResult();
      setSource({ name: f.name, file: f, url });
      setRotation(0);
    };
    v.onerror = acceptWithoutPreview;
    timer = setTimeout(acceptWithoutPreview, 8000);
    v.src = url;
  };

  const handleNewCaption = () => {
    clearResult();
    setSource(null);
    setRotation(0);
  };

  /* One entry per caption project: a re-render updates it instead of adding another. */
  const saveToLibrary = (saving, stored, isUpdate) => {
    const { videoUrl, srtUrl, assUrl, duration, language: spoken, stats } = saving;
    const now = Date.now();
    const entry = (isUpdate && saved.current) || { key: `local-${now}`, row: Promise.resolve(null) };
    saved.current = entry;
    const title = source.name || 'Caption Output';
    const metadata = {
      style: captionStyle, format: 'MP4', language: spoken, words: stats.words, captions: stats.captions, stored,
      srt_url: srtUrl, ass_url: assUrl, ...(isUpdate ? { modified_at: new Date(now).toISOString() } : {}),
      editor: packEditor({ settings, custom, chosenEngine, result: saving }),
    };
    setSessionFiles(prev => {
      const old = prev.find(f => f.key === entry.key);
      return [
        { key: entry.key, name: title, format: 'MP4', ...old, url: videoUrl, style: captionStyle, metadata, duration, timestamp: now },
        ...prev.filter(f => f !== old),
      ];
    });
    entry.row = entry.row.then(async id => {
      const updated = id && await updateProjectOutput(id, { outputUrl: videoUrl, durationSeconds: duration, metadata });
      if (updated) return id;
      const row = await createProject({ title, type: 'captions', outputUrl: videoUrl, durationSeconds: duration, metadata });
      if (row?.id) setSessionFiles(prev => prev.map(f => (f.key === entry.key ? { ...f, id: row.id } : f)));
      return row?.id || null;
    }).catch(err => {
      console.error('Could not save the caption project:', err);
      return null;
    });
  };

  const uploadSource = async () => {
    const { file } = source;
    if (!file) {
      throw Object.assign(new Error('The original video is no longer on the server. Add the same video with "Replace Video", then try again.'), { code: 'source_missing' });
    }
    if (uploaded.current?.file !== file) {
      setStage('uploading');
      setUploadFraction(0);
      uploaded.current = { file, path: await uploadVideo(file, setUploadFraction) };
    }
    return uploaded.current.path;
  };

  const onStage = (next, text) => { if (next) setStage(next); setStageText(text); };

  const start = async work => {
    if (!source || inFlight.current) return;
    inFlight.current = true;
    setConfirming(false);
    setFailed('');
    setStageText('');
    try { await work(); }
    finally {
      inFlight.current = false;
      setStage(null);
      setRerendering(false);
    }
  };

  /* Full pipeline: a new video, or another recognition language / engine. */
  const runGenerate = ({ resumeId } = {}) => start(async () => {
    const jobId = resumeId || newJobId();
    try {
      const server = caps.status === 'ready' || resumeId ? caps : await loadCapabilities();
      if (server !== caps) setCaps(server);
      const request = { settings: { ...settings, engine: chosenEngine || 'auto' }, caps: server, onStage };
      if (server.jobs) rememberPending({ jobId, name: source.name, style: captionStyle, language, engine: chosenEngine, fps, custom });
      const fromUpload = async () => {
        const path = await uploadSource();
        setStage('generating'); // refined by the backend's own stage messages when it sends them
        try { return await generate({ ...request, path, jobId }); }
        catch (err) {
          if (err.code !== 'job_lost') throw err; // the server restarted: send the video again, once
          uploaded.current = null;
          const again = await uploadSource();
          setStage('generating');
          return generate({ ...request, path: again, jobId });
        }
      };
      // A new transcription of the same video reuses the server's copy while it exists.
      const fromProject = async () => {
        setStage('generating');
        try { return await generate({ ...request, projectId: result.project.id, jobId: newJobId() }); }
        catch (err) { if (!['project_unavailable', 'job_lost'].includes(err.code)) throw err; return fromUpload(); }
      };
      const fromReload = () => { setStage('generating'); return resumeGenerate(resumeId, onStage); };
      const { videoUrl, metadata } = await (resumeId ? fromReload() : server.v2 && result?.project ? fromProject() : fromUpload());
      const used = { ...settings, engine: metadata.engine_used || engine };
      const rows = createRows(metadata.transcript || []);
      const next = {
        videoUrl, assUrl: metadata.ass_url || '', srtUrl: metadata.srt_url || '', language: metadata.language,
        stats: { words: metadata.total_words, captions: metadata.total_captions }, duration: metadata.duration || 0,
        original: rows, rendered: rows, settingsKey: keyOf(used), speechKey: speechKeyOf(used), updated: false,
        renderedLanguage: language, engineUsed: metadata.engine_used || null, outputFps: metadata.output_fps || null,
        project: metadata.project_id ? { id: metadata.project_id, version: metadata.version, captionTimes: metadata.caption_times } : null,
      };
      player.keepPosition();
      setResult(next);
      setDraft(rows);
      setEditing(false);
      lostRender.current = false;
      const stored = !!metadata.supabase_url;
      // Without storage the link is temporary (gone after the server restarts).
      showToast(stored ? 'Captions are ready' : 'Captions ready, but the video could not be saved to your library. Download it now.');
      saveToLibrary(next, stored, !!result);
    } catch (err) {
      console.error('Caption generation error:', err);
      uploaded.current = null; // the server copy may be gone: upload again on retry
      const message = errorMessage(err);
      setFailed(message);
      showToast(message);
    } finally { forgetPending(); }
  });

  /* The page was reloaded while the server was working (phones do this in the background): show that work again. */
  useEffect(() => {
    readPending().then(p => {
      if (!p || inFlight.current) return;
      setCaptionStyle(p.style);
      setLanguage(p.language);
      setChosenEngine(p.engine);
      setFps(p.fps);
      setCustom({ ...DEFAULT_CUSTOM, ...p.custom });
      setSource({ name: p.name, file: null, url: null, noPreview: true });
      setPending(p.jobId);
    });
  }, []);
  const resumePending = useEffectEvent(jobId => runGenerate({ resumeId: jobId }));
  useEffect(() => { if (pending) resumePending(pending); }, [pending]);

  /* Transcript corrections and new settings: rendered from the original video and the saved
     words and timestamps. Speech recognition never runs here, not even after an error. */
  const runRerender = () => start(async () => {
    setRerendering(true);
    setStage('applying');
    const edits = editsOf(result.original, draft);
    const request = { edits, settings, caps, onStage: (s, text) => onStage(s in RERENDER_STAGE ? s : null, text) };
    const savedProject = { ...result.project, original: result.original, language: result.language, engineUsed: result.engineUsed };

    const viaProject = async () => {
      let project = savedProject;
      for (let attempt = 0; ; attempt += 1) {
        try {
          return await rerender({ ...request, project });
        } catch (err) {
          // A render whose connection dropped may still have finished: continue from that version.
          if (err.code === 'conflict' && lostRender.current && attempt === 0) { project = { ...project, version: err.version }; continue; }
          if (err.code === 'conflict') setResult(r => ({ ...r, project: { ...r.project, version: err.version } }));
          if (!['project_unavailable', 'job_lost'].includes(err.code) || attempt > 1) throw err;
          return rerender({ ...request, project, recovery: { path: await uploadSource() } }); // expired on the server
        }
      }
    };
    // Servers without /rerender accept a finished transcript instead of transcribing.
    const viaTranscript = async () => {
      const path = await uploadSource();
      setStage('rendering');
      return generate({ path, settings, caps, onStage: request.onStage, words: timed.words.map(({ word, start: from, end }) => ({ word, start: from, end })) });
    };

    try {
      const { videoUrl, metadata } = await (caps.rerender && result.project ? viaProject() : viaTranscript());
      const next = {
        ...result, videoUrl, assUrl: metadata.ass_url || '', srtUrl: metadata.srt_url || '',
        stats: { words: metadata.total_words, captions: metadata.total_captions }, duration: metadata.duration || result.duration,
        rendered: draft, settingsKey, updated: true, outputFps: metadata.output_fps || null,
        project: result.project && metadata.project_id ? { ...result.project, id: metadata.project_id, version: metadata.version } : result.project,
      };
      player.keepPosition();
      setResult(next);
      setEditing(false);
      lostRender.current = false;
      const stored = !!metadata.supabase_url;
      showToast(stored ? 'Captions updated successfully.' : 'Captions updated, but the video could not be saved to your library. Download it now.');
      saveToLibrary(next, stored, true);
    } catch (err) {
      console.error('Caption re-render error:', err);
      if (err.code === 'connection') lostRender.current = true;
      else if (err.code !== 'invalid_transcript' && err.code !== 'sign_in') uploaded.current = null;
      const message = `${['invalid_transcript', 'conflict'].includes(err.code) ? err.message : errorMessage(err)} Your changes are kept in this editor.`;
      setFailed(message);
      showToast(message);
    }
  });
  const submit = () => {
    if (!result) runGenerate();
    else if (!needsSpeech) runRerender();
    else if (failed) runGenerate(); // retry: already confirmed
    else setConfirming(true);
  };
  const cancelRegenerate = useCallback(() => setConfirming(false), []);

  const handleExport = async format => {
    if (!result || exporting) return;
    // Always the files of the last finished render, never of unrendered edits.
    let url = { ASS: result.assUrl, SRT: result.srtUrl }[format] ?? result.videoUrl;
    if (format === 'SRT' && !url) {
      const { words } = timedWords(result.rendered, result.duration);
      url = URL.createObjectURL(new Blob([toSrt(groupWords(words, 7))], { type: 'application/x-subrip' }));
    }
    if (!url) {
      showToast('No subtitle file available');
      return;
    }
    setExporting(true);
    showToast('Preparing download...');
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Download failed');
      const blobUrl = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = downloadName('captions', source.name, format.toLowerCase());
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      showToast('Download started');
    } catch {
      showToast('Download failed. Try right-clicking the video and "Save as".');
    } finally {
      setExporting(false);
    }
  };

  /* Back into the editor with its settings and transcript. Files from before that was stored open in Projects. */
  const openFile = sf => {
    const editor = sf.url && unpackEditor(sf.metadata);
    if (!editor) { navigate(sf.id ? `/projects?highlight=${sf.id}` : '/projects'); return; }
    if (inFlight.current) { showToast('Please wait until the current video is finished.'); return; }
    clearResult();
    uploaded.current = null;
    const savedCustom = { ...DEFAULT_CUSTOM, ...editor.custom };
    setSource({ name: sf.name, file: null, url: null });
    setRotation(0);
    setCaptionStyle(editor.style);
    setLanguage(editor.language);
    setChosenEngine(editor.engine || null);
    setFps(editor.fps);
    setCustom(savedCustom);
    setDraft(editor.rendered);
    const used = {
      ...toSettings({ style: editor.style, language: editor.language, fps: editor.fps, custom: savedCustom, rotation: 0 }),
      engine: editor.engine_used || editor.engine || recommendedEngine(editor.language),
    };
    const { metadata: m } = sf;
    setResult({
      videoUrl: sf.url, assUrl: m.ass_url || '', srtUrl: m.srt_url || '', language: editor.spoken,
      stats: { words: m.words, captions: m.captions }, duration: sf.duration || 0,
      original: editor.original, rendered: editor.rendered, settingsKey: keyOf(used), speechKey: speechKeyOf(used), updated: false,
      renderedLanguage: editor.language, engineUsed: editor.engine_used, outputFps: editor.output_fps, project: editor.project,
    });
    newWords.current = Math.max(0, ...editor.rendered.filter(r => r.inserted).map(r => +r.id.slice(4) || 0));
    saved.current = { key: sf.key, row: Promise.resolve(sf.id || null) };
    document.getElementById('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const downloadFile = sf => {
    const a = document.createElement('a');
    const name = downloadName('captions', sf.name, 'mp4');
    a.href = namedDownloadUrl(sf.url, name);
    a.download = name;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const deleteFile = async sf => {
    try {
      await deleteProject(sf.id);
      setSessionFiles(prev => prev.filter(f => f.id !== sf.id));
      showToast('File deleted');
    } catch (err) {
      console.error('Failed to delete project:', err);
      showToast('Could not delete the file. Please try again.');
    }
  };

  const saveDuration = (sf, duration) => {
    setSessionFiles(prev => prev.map(f => (f.key === sf.key ? { ...f, duration } : f)));
    if (sf.id) {
      supabase.from('projects').update({ duration_seconds: duration }).eq('id', sf.id)
        .then(({ error }) => { if (error) console.error('Failed to update project duration:', error); });
    }
  };

  // Settings changes can swap the preview between the rendered and the live version.
  const change = fn => value => { player.keepPosition(); setFailed(''); fn(value); };
  const selectStyle = change(id => {
    if (id === captionStyle) return;
    setCaptionStyle(id);
    // Colours, font and word limit belong to the preset; size mode and position carry over.
    setCustom(c => ({ ...c, textColor: '', highlightColor: '', fontName: '', maxWords: null }));
  });

  const editRows = useCallback(fn => {
    player.keepPosition();
    setFailed('');
    setDraft(fn);
  }, [player]);
  // null removes the word; a recognised word stays in the list so it can be restored.
  const setWordText = useCallback((id, text) => editRows(rows => rows.flatMap(r => (
    r.id !== id ? [r] : text === null && r.inserted ? [] : [{ ...r, text: text ?? '' }]))), [editRows]);
  const insertWord = useCallback(after => {
    newWords.current += 1;
    const row = { id: `new_${newWords.current}`, text: '', inserted: true };
    editRows(rows => rows.flatMap(r => (r.id === after ? [r, row] : [r])));
    return row.id;
  }, [editRows]);
  const renderedRows = result?.rendered;
  const restoreWord = useCallback(id => editRows(rows => {
    const before = renderedRows.find(r => r.id === id);
    return rows.map(r => (r.id === id && before ? before : r));
  }), [editRows, renderedRows]);
  const cancelEdits = () => { editRows(() => result.rendered); setEditing(false); };
  const resetTranscript = () => { editRows(() => result.original); setEditing(false); };

  const serverStage = stageText && `${stageText[0].toUpperCase()}${stageText.slice(1).replace(/[.…]+$/, '')}…`;
  const note = busy ? (stage === 'uploading' ? null : serverStage || (rerendering ? RERENDER_STAGE[stage] : null))
    : failed ? failed
    : needsSpeech ? `Language or engine changed: the video will be transcribed again${edited ? ', replacing your transcript edits' : ''}.`
    : result && blocked ? 'Fix the highlighted word in the Transcript tab before re-rendering.'
    : changed ? 'Re-rendering applies your changes without transcribing again.'
    : null;
  const badge = source?.noPreview && !result ? 'Preview not available in this browser · captions will still work' : busy ? null : showRendered ? null : result && !source.url ? `Saved version · ${needsSpeech ? 'regenerate' : 're-render'} to apply` : result ? needsSpeech ? 'Live preview · regenerate to apply' : 'Live preview · re-render to apply' : 'Style preview · sample text';

  const tabs = [
    { id: 'styles', label: `Styles (${CAPTION_STYLES.length})`, content: <StylesTab value={captionStyle} onChange={selectStyle} disabled={busy} /> },
    {
      id: 'customise', label: 'Customise',
      content: (
        <CustomiseTab style={style} custom={custom} disabled={busy} isDefault={JSON.stringify(custom) === JSON.stringify(DEFAULT_CUSTOM)}
          onChange={change(patch => setCustom(c => ({ ...c, ...patch })))} onReset={() => change(setCustom)(DEFAULT_CUSTOM)} />
      ),
    },
    {
      id: 'transcript', label: 'Transcript',
      content: (
        <TranscriptTab rows={draft} timed={timed.words} problem={timed.problem} changed={changedRows} clock={player.clock}
          stats={{ words: timed.words.length, captions: result?.stats.captions || 0, duration: result?.duration || 0 }}
          editing={editing} busy={busy} canRerender={changed && !needsSpeech && !blocked} stageMessage={RERENDER_STAGE[stage]}
          renderState={rerendering ? 'rendering' : status === 'rerenderFailed' ? 'failed' : status === 'updated' ? 'updated' : null}
          resettable={!!result && changedIds(result.original, draft).size > 0}
          onEdit={() => setEditing(true)} onText={setWordText} onInsert={insertWord} onRestore={restoreWord} onSeek={player.seek}
          onCancel={cancelEdits} onReset={resetTranscript} onRerender={runRerender} />
      ),
    },
  ];

  if (CAPTIONS_TEMPORARILY_UNAVAILABLE) {
    return (
      <main id="main" className="flex-1 overflow-y-auto bg-[linear-gradient(135deg,#f0f4ff_0%,#f8fafc_45%,#f5f0ff_100%)] p-6 lg:p-8">
        <div className="flex min-h-full items-center justify-center">
          <section
            aria-labelledby="captions-service-heading"
            className="w-full max-w-xl rounded-3xl border border-white/80 bg-white/80 p-8 text-center shadow-[0_12px_40px_rgba(37,99,235,0.08)] backdrop-blur-xl sm:p-12"
          >
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Wrench size={28} aria-hidden="true" />
            </div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">
              Temporary service update
            </p>
            <h1 id="captions-service-heading" className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
              Captions is under maintenance
            </h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-600 sm:text-base">
              Sorry for the inconvenience. We’re working on the service and hope to have it back soon. Please check back later.
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main id="main" className="flex-1 overflow-y-auto">
      <Helmet>
        <title>AI Caption Generator for Videos | ORYN Engine</title>
        <meta name="description" content="Add styled captions to your videos with ORYN Engine. Choose from 20 caption styles, customize colors and fonts, and export as MP4 or subtitle files." />
        <link rel="canonical" href="https://www.orynengine.com/caption-generation" />
      </Helmet>
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-lg animate-[fadeIn_0.2s_ease]">
          {toast}
        </div>
      )}
      <div className="relative min-h-full p-4 sm:p-6 lg:p-8 space-y-5 overflow-hidden" style={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #f8fafc 40%, #f5f0ff 100%)' }}>
        {/* Floating orbs */}
        <div className="pointer-events-none absolute -top-20 -right-20 w-[400px] h-[400px] rounded-full bg-gradient-to-br from-blue-200/30 to-indigo-300/20 blur-[80px] animate-breathe" />
        <div className="pointer-events-none absolute top-[60%] -left-32 w-[300px] h-[300px] rounded-full bg-gradient-to-tr from-blue-200/25 to-indigo-200/15 blur-[70px] animate-breathe" style={{ animationDelay: '1.2s' }} />
        <div className="pointer-events-none absolute bottom-0 right-[20%] w-[250px] h-[250px] rounded-full bg-gradient-to-t from-blue-100/20 to-indigo-100/10 blur-[60px] animate-breathe" style={{ animationDelay: '2.5s' }} />

        {/* Heading with Help & Feedback */}
        <div className="flex items-center justify-between">
          <h1 className="text-[22px] font-bold text-slate-800 tracking-tight">AI Caption Generator</h1>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowHelpModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-semibold text-blue-600 bg-white/80 backdrop-blur-sm border border-white/90 shadow-[0_2px_8px_rgba(37,99,235,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(37,99,235,0.15),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200">
              <HelpCircle size={14} />
              Help
            </button>
            <button onClick={() => setShowFeedbackModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-semibold text-blue-600 bg-white/80 backdrop-blur-sm border border-white/90 shadow-[0_2px_8px_rgba(37,99,235,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-[0_4px_12px_rgba(37,99,235,0.15),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200">
              <MessageSquare size={14} />
              Feedback
            </button>
          </div>
        </div>

        {/* Progress Stepper */}
        <div className="relative bg-white/60 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_4px_24px_rgba(0,0,0,0.04),0_0_0_1px_rgba(255,255,255,0.6)_inset] px-3 sm:px-6 py-3 sm:py-4 overflow-hidden">
          <div className="absolute inset-0 opacity-[0.025] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #3b82f6 0.5px, transparent 0)', backgroundSize: '20px 20px' }} />
          <div className="flex items-center justify-between flex-1">
            {[
              { n: 1, label: 'Upload video' },
              { n: 2, label: 'Configure style' },
              { n: 3, label: 'Generate' },
              { n: 4, label: 'Export' },
            ].map((step, idx) => {
              const isCurrent = currentStep === step.n;
              const isDone = currentStep > step.n;
              return (
                <div key={step.n} className="flex items-center gap-2 flex-1">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-all duration-300 ${
                      isDone ? 'bg-emerald-100 text-emerald-600 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                        : isCurrent ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_4px_14px_rgba(37,99,235,0.4)]'
                        : 'bg-slate-100/80 text-slate-400'
                    }`}>
                      {isDone ? (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      ) : step.n}
                    </div>
                    <span className={`text-[13px] font-medium whitespace-nowrap transition-colors hidden sm:inline ${isDone ? 'text-emerald-700' : isCurrent ? 'text-slate-900' : 'text-slate-400'}`}>{step.label}</span>
                  </div>
                  {idx < 3 && <div className={`flex-1 h-[2px] rounded-full mx-1.5 sm:mx-3 transition-colors duration-500 ${isDone ? 'bg-emerald-300' : 'bg-slate-300'}`} />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Workspace: two columns when there is room; video first on small screens */}
        <div className="@container">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-5">
            <PreviewPanel
              className="min-w-0 @2xl:order-2 @2xl:h-[clamp(600px,calc(100dvh-265px),860px)]"
              file={source && (source.file || source)} src={videoSrc} videoRef={videoRef} player={player} busy={busy} result={result}
              rotation={showRendered ? 0 : rotation} onRotate={() => setRotation(r => (r + 90) % 360)}
              onFile={handleFile} onNew={handleNewCaption} exporting={exporting} outdated={changed} onExport={handleExport}
              badge={badge} maxMB={Math.round(maxBytes / 1024 / 1024)}
              renderOverlay={showRendered || (result && !source?.url) ? null : (width, height) => (
                <CaptionOverlay clock={player.clock} words={timed.words} language={language} style={style} custom={custom} width={width} height={height} />
              )}
            />
            <SettingsPanel
              className="min-w-0 @2xl:order-1 h-[640px] @2xl:h-[clamp(600px,calc(100dvh-265px),860px)]"
              styleLabel={style.name} language={language} onLanguage={change(setLanguage)}
              engine={engine} onEngine={change(setChosenEngine)} fps={fps} onFps={change(setFps)} caps={caps} onRetryCaps={retryCapabilities}
              tabs={tabs} status={status} rerendering={rerendering} uploadFraction={uploadFraction} onGenerate={submit} note={note} noteIsError={!busy && !!failed}
              canGenerate={!!source && (!result || needsSpeech || (changed && !blocked))}
            />
          </div>
        </div>

        <RecentFiles files={sessionFiles} loading={loadingSf} onOpen={openFile} onDownload={downloadFile} onDelete={deleteFile} onDuration={saveDuration} />

        {confirming && <RegenerateDialog what={result?.speechKey.startsWith(`${language}|`) ? 'AI engine' : 'recognition language'} onCancel={cancelRegenerate} onConfirm={() => runGenerate()} />}
        {showHelpModal && <HelpDialog onClose={() => setShowHelpModal(false)} />}
        {showFeedbackModal && <FeedbackDialog onClose={() => setShowFeedbackModal(false)} showToast={showToast} />}
      </div>
    </main>
  );
}
