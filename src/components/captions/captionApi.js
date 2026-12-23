/* Client for the caption backend (Gradio Space, or the local studio adapter that
   speaks the same protocol): upload -> call -> server-sent events. */

import { supabase } from '../../supabaseClient';

const BASE = (import.meta.env.VITE_HF_CAPTION_SPACE || 'https://kartikjain12345-oryn-caption-engine.hf.space').replace(/\/+$/, '');

/* What the caption server can do. status: 'loading' | 'ready' | 'error'.
   engines / fps: { [value]: { available, reason } }. */
export const CAPABILITIES_LOADING = { status: 'loading', engines: {}, fps: {}, v2: false, rerender: false, jobs: false, maxFileSize: null };
export const CAPABILITIES_ERROR = { ...CAPABILITIES_LOADING, status: 'error' };

const byValue = (list, key) => Object.fromEntries((list || []).map(o => [o[key], { available: !!o.available, reason: o.reason || null }]));

/* AbortSignal.timeout does not exist in older Safari versions. */
function fetchWithTimeout(url, ms, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

/* Never rejects. A sleeping Space can take a while to answer, hence the long timeout. */
export async function loadCapabilities() {
  const get = async path => {
    const res = await fetchWithTimeout(`${BASE}${path}`, 60000);
    if (!res.ok) throw Object.assign(new Error(`${path}: ${res.status}`), { status: res.status });
    // Gradio answers unknown addresses with its own web page instead of a 404.
    if (!res.headers.get('content-type')?.includes('json')) throw Object.assign(new Error(`${path}: not available`), { status: 404 });
    return res.json();
  };
  try {
    const c = await get('/api/captions/capabilities');
    return { status: 'ready', engines: byValue(c.engines, 'id'), fps: byValue(c.fps, 'value'), v2: true, rerender: !!c.rerender, jobs: !!c.jobs, maxFileSize: c.max_file_size || null };
  } catch (err) {
    if (err.status !== 404) return CAPABILITIES_ERROR;
  }
  // A server from before engine / frame-rate selection: it answers, but only takes the original inputs.
  try {
    const info = await get('/gradio_api/info');
    return { ...CAPABILITIES_LOADING, status: 'ready', fps: { source: { available: true, reason: null } }, maxFileSize: info.max_file_size || null };
  } catch { return CAPABILITIES_ERROR; }
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
/* code: 'connection', or a code from the server ('project_unavailable', 'conflict', ...). */
const captionError = (code, message, details) => Object.assign(new Error(message), { code, ...details });
const connectionLost = () => captionError('connection', 'Connection to caption server lost');

/* XHR instead of fetch: it reports real upload progress. */
function uploadOnce(file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('files', file, file.name || 'video.mp4');
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/gradio_api/upload`);
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onload = () => {
      if (xhr.status >= 500) { reject(connectionLost()); return; } // starting up or restarting
      if (xhr.status < 200 || xhr.status >= 300) { reject(new Error(`Upload failed: ${xhr.status}`)); return; }
      try { resolve(JSON.parse(xhr.responseText)[0]); }
      catch { reject(new Error('Invalid response from server')); }
    };
    xhr.onerror = () => reject(connectionLost());
    xhr.send(form);
  });
}

const UPLOAD_RETRY_WAITS = [2000, 5000, 10000, 20000];

/* A lost connection starts the upload again. */
export async function uploadVideo(file, onProgress) {
  for (let attempt = 0; ; attempt += 1) {
    try { return await uploadOnce(file, onProgress); }
    catch (err) {
      if (err.code !== 'connection' || attempt >= UPLOAD_RETRY_WAITS.length) throw err;
      await sleep(UPLOAD_RETRY_WAITS[attempt]);
      onProgress?.(0);
    }
  }
}

/* Backend progress messages -> the stage shown to the user. */
function stageFor(message) {
  const m = (message || '').toLowerCase();
  if (m.includes('applying')) return 'applying';
  if (m.includes('timing')) return 'timing';
  if (m.includes('animation')) return 'animating';
  if (m.includes('finalising')) return 'finalising';
  if (m.includes('render')) return 'rendering';
  if (m.includes('transcribing') || m.includes('recovering')) return 'transcribing';
  if (m.includes('audio') || m.includes('model')) return 'preparing';
  if (m.includes('segment') || m.includes('transcript')) return 'generating';
  return null;
}

function resolveVideoUrl(result, metadata) {
  if (metadata?.supabase_url) return metadata.supabase_url;
  const raw = result?.video?.url || result?.url || result?.video?.path || result?.path || (typeof result === 'string' ? result : '');
  if (!raw) return '';
  if (raw.startsWith('http')) return raw;
  return raw.startsWith('/gradio_api/') ? `${BASE}${raw}` : `${BASE}/gradio_api/file=${raw}`;
}

function streamResult(endpoint, eventId, onStage) {
  return new Promise((resolve, reject) => {
    const es = new EventSource(`${BASE}/gradio_api/call/${endpoint}/${eventId}`);
    const finish = fn => { es.close(); fn(); };
    const report = message => { if (message) onStage?.(stageFor(message), message); };

    es.addEventListener('generating', e => {
      try { report(JSON.parse(e.data)?.[1]?.stage); } catch { /* not a status update */ }
    });
    es.addEventListener('progress', e => {
      try { report(JSON.parse(e.data)?.message); } catch { /* not a status update */ }
    });
    es.addEventListener('complete', e => finish(() => {
      try { resolve(JSON.parse(e.data)); } catch { reject(new Error('Invalid response from server')); }
    }));
    // Receives both the server's "error" event (has data) and connection failures (no data).
    es.addEventListener('error', e => finish(() => {
      if (e.data === undefined) { reject(connectionLost()); return; }
      let msg = 'Server processing failed';
      try { const d = JSON.parse(e.data); if (typeof d === 'string') msg = d; else if (d?.error) msg = d.error; } catch { /* keep default */ }
      reject(new Error(msg));
    }));
  });
}

/* The server checks who owns a project before using it again. Only servers with projects get the token. */
async function authHeader(caps) {
  if (!caps.rerender) return {};
  const { data } = await supabase.auth.getSession();
  return data.session ? { 'X-Oryn-Token': data.session.access_token } : {};
}

const fileInput = path => ({ video: { path, meta: { _type: 'gradio.FileData' } } });

const OFFLINE_LIMIT = 5 * 60 * 1000;
const POLL_WAIT = 1500;

export function newJobId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
}

/* Repeats a job request until the server answers. Safe: the server starts each job id only once. */
async function askServer(path, options, onStage) {
  let offline = 0; // counted in waits, so a locked phone (timers stopped) is not "offline for an hour"
  for (let attempt = 0; ; attempt += 1) {
    const started = Date.now();
    try {
      const res = await fetchWithTimeout(`${BASE}/api/captions/jobs${path}`, 30000, options);
      if (res.status < 500 && res.status !== 405) return res; // 405: the server is still starting
    } catch { /* offline, or the page was in the background */ }
    if (offline > OFFLINE_LIMIT) throw connectionLost();
    if (attempt > 0) onStage?.(null, 'Connection lost. Reconnecting...');
    const wait = Math.min(1000 * 2 ** attempt, 8000);
    offline += wait + Math.min(Date.now() - started, 30000);
    await sleep(wait);
  }
}

/* Waits for a job of the server; it keeps running there while this page is offline, hidden or reloading. */
async function followJob(jobId, onStage) {
  for (;;) {
    const res = await askServer(`/${jobId}`, undefined, onStage);
    if (res.status === 404) throw captionError('job_lost', 'The caption server was restarted. Please try again.');
    if (!res.ok) throw captionError('submit', `Status failed: ${res.status}`);
    const job = await res.json().catch(() => ({}));
    if (job.status === 'done') return job.result;
    if (job.status === 'error') throw captionError('failed', job.message);
    if (job.message) onStage?.(stageFor(job.message), job.message);
    await sleep(POLL_WAIT);
  }
}

async function runJob(kind, data, caps, onStage, jobId) {
  const res = await askServer('', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...await authHeader(caps) },
    body: JSON.stringify({ job_id: jobId, kind, data }),
  }, onStage);
  if (res.status === 410) throw captionError('job_lost', 'The uploaded video is no longer on the server. Please try again.');
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({}));
    throw captionError('submit', typeof detail === 'string' ? detail : `Submit failed: ${res.status}`);
  }
  return followJob(jobId, onStage);
}

/* Older servers: one event stream, which cannot be picked up again. */
async function runStream(endpoint, data, caps, onStage) {
  let res;
  try {
    res = await fetch(`${BASE}/gradio_api/call/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...await authHeader(caps) },
      body: JSON.stringify({ data }),
    });
  } catch {
    throw connectionLost();
  }
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({}));
    throw captionError('submit', typeof detail === 'string' ? detail : `Submit failed: ${res.status}`);
  }
  const { event_id: eventId } = await res.json();
  return streamResult(endpoint, eventId, onStage);
}

function checkResult([video, metadata]) {
  if (metadata?.error) {
    throw captionError(metadata.error, metadata.error === 'no_speech' ? 'No speech was detected in the video.'
      : metadata.error === 'no_captions' ? 'Could not generate captions from the audio.'
      : metadata.message || metadata.error, { version: metadata.version });
  }
  const videoUrl = resolveVideoUrl(video, metadata);
  if (!videoUrl) throw new Error('No output video was returned');
  return { videoUrl, metadata: metadata || {} };
}

/* settings: { style, language, engine ('auto' = the server's choice), fps ('source' | 30 | 60), position, fontSize (0 = auto), maxWords (0 = default),
   rotation, textColor, highlightColor, fontName }.
   words: existing transcript; when given, the server skips transcription.
   projectId: transcribe the video of an earlier result again; no path needed. */
export async function generate({ path, projectId, settings: s, words, caps, onStage, jobId = newJobId() }) {
  const endpoint = caps.v2 ? 'generate_v2' : 'generate';
  const data = [
    path ? fileInput(path) : null,
    s.style, s.language, s.position, s.fontSize, s.maxWords, s.rotation,
    s.textColor, s.highlightColor, false,
    words?.length ? JSON.stringify(words) : '',
    s.fontName,
  ];
  if (endpoint === 'generate_v2') data.push(s.engine, String(s.fps), projectId || '');
  return checkResult(await (caps.jobs ? runJob('generate', data, caps, onStage, jobId) : runStream(endpoint, data, caps, onStage)));
}

/* The result of a generation started before the page was reloaded. */
export const resumeGenerate = async (jobId, onStage) => checkResult(await followJob(jobId, onStage));

/* Corrections and new settings for finished captions: the server reuses its saved source video,
   words and timestamps. recovery = { path, original }: only when the server no longer has the
   project; it is rebuilt from the original video and transcript, still without transcribing. */
export async function rerender({ project, edits, settings: s, caps, onStage, recovery }) {
  const request = {
    project_id: project.id, base_version: project.version,
    style: s.style, fps: s.fps, font_size: s.fontSize, max_words: s.maxWords, position: s.position,
    text_color: s.textColor, highlight_color: s.highlightColor, font_name: s.fontName,
    edited_words: edits,
    ...(recovery ? {
      original_words: project.original.map(r => ({ id: r.id, word: r.text, start: r.start, end: r.end, c: r.c })),
      caption_times: project.captionTimes, language: project.language, engine_used: project.engineUsed || undefined,
    } : {}),
  };
  const data = [recovery ? fileInput(recovery.path) : null, JSON.stringify(request)];
  return checkResult(await (caps.jobs ? runJob('rerender', data, caps, onStage, newJobId()) : runStream('rerender', data, caps, onStage)));
}

/* What the user reads. Problems with the video itself keep the server's own explanation. */
export function errorMessage(err) {
  const msg = err.message || '';
  if (['source_missing', 'sign_in', 'no_audio', 'bad_video', 'too_long', 'job_lost'].includes(err.code)) return msg;
  if (/no[ _]speech/i.test(msg)) return 'No speech was found in this video. If it only has music or sound effects, there is nothing to caption. If someone is speaking, choose the language yourself and try again.';
  if (msg.includes('401') || msg.includes('could not be accessed')) return 'Caption server is temporarily unavailable. Please try again later.';
  if (msg.includes('GPU') || msg.includes('queue')) return 'Server is busy. Please wait a moment and try again.';
  if (msg.includes('Connection') || msg.includes('Failed to fetch')) return 'Lost connection to the caption server. Check your internet and try again.';
  return msg || 'Caption generation failed. Please try again.';
}
