/* Client for the caption backend (Gradio Space, or the local studio adapter that
   speaks the same protocol): upload -> call -> server-sent events. */

import { supabase } from '../../supabaseClient';

const BASE = (import.meta.env.VITE_HF_CAPTION_SPACE || 'https://kartikjain12345-oryn-caption-engine.hf.space').replace(/\/+$/, '');

export const NO_CAPABILITIES = { engine: false, fps: false, rerender: false, maxFileSize: null };

let capabilities = null;

/* /generate_v2 adds the engine and frame-rate inputs. Servers without it only
   accept the original 12 inputs, so those options must not be offered there.
   /rerender updates finished captions from the project saved on the server. */
export function getCapabilities() {
  if (!capabilities) {
    capabilities = fetch(`${BASE}/gradio_api/info`)
      .then(res => { if (!res.ok) throw new Error(`Info failed: ${res.status}`); return res.json(); })
      .then(info => {
        const v2 = !!info.named_endpoints?.['/generate_v2'];
        return { engine: v2, fps: v2, rerender: !!info.named_endpoints?.['/rerender'], maxFileSize: info.max_file_size || null };
      })
      .catch(() => { capabilities = null; return NO_CAPABILITIES; });
  }
  return capabilities;
}

/* XHR instead of fetch: it reports real upload progress. */
export function uploadVideo(file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('files', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/gradio_api/upload`);
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) { reject(new Error(`Upload failed: ${xhr.status}`)); return; }
      try { resolve(JSON.parse(xhr.responseText)[0]); }
      catch { reject(new Error('Invalid response from server')); }
    };
    xhr.onerror = () => reject(new Error('Connection to caption server lost'));
    xhr.send(form);
  });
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

/* code: 'connection', or a code from the server ('project_unavailable', 'conflict', ...). */
const captionError = (code, message, details) => Object.assign(new Error(message), { code, ...details });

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
    const report = message => { const stage = stageFor(message); if (stage) onStage?.(stage); };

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
      if (e.data === undefined) { reject(captionError('connection', 'Connection to caption server lost')); return; }
      let msg = 'Server processing failed';
      try { const d = JSON.parse(e.data); if (typeof d === 'string') msg = d; else if (d?.error) msg = d.error; } catch { /* keep default */ }
      reject(new Error(msg));
    }));
  });
}

/* The server checks who owns a project before updating it. Only servers with /rerender get the token. */
async function authHeader(caps) {
  if (!caps.rerender) return {};
  const { data } = await supabase.auth.getSession();
  return data.session ? { 'X-Oryn-Token': data.session.access_token } : {};
}

const fileInput = path => ({ video: { path, meta: { _type: 'gradio.FileData' } } });

async function run(endpoint, data, caps, onStage) {
  let res;
  try {
    res = await fetch(`${BASE}/gradio_api/call/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...await authHeader(caps) },
      body: JSON.stringify({ data }),
    });
  } catch {
    throw captionError('connection', 'Connection to caption server lost');
  }
  if (!res.ok) throw captionError('submit', `Submit failed: ${res.status}`);
  const { event_id: eventId } = await res.json();
  const [video, metadata] = await streamResult(endpoint, eventId, onStage);

  if (metadata?.error) {
    throw captionError(metadata.error, metadata.error === 'no_speech' ? 'No speech was detected in the video.'
      : metadata.error === 'no_captions' ? 'Could not generate captions from the audio.'
      : metadata.message || metadata.error, { version: metadata.version });
  }
  const videoUrl = resolveVideoUrl(video, metadata);
  if (!videoUrl) throw new Error('No output video was returned');
  return { videoUrl, metadata: metadata || {} };
}

/* settings: { style, language, engine, fps, position, fontSize (0 = auto), maxWords (0 = default),
   rotation, textColor, highlightColor, fontName }.
   words: existing transcript; when given, the server skips transcription. */
export function generate({ path, settings: s, words, caps, onStage }) {
  const endpoint = caps.engine || caps.fps ? 'generate_v2' : 'generate';
  const data = [
    fileInput(path),
    s.style, s.language, s.position, s.fontSize, s.maxWords, s.rotation,
    s.textColor, s.highlightColor, false,
    words?.length ? JSON.stringify(words) : '',
    s.fontName,
  ];
  if (endpoint === 'generate_v2') data.push(s.engine, s.fps);
  return run(endpoint, data, caps, onStage);
}

/* Corrections and new settings for finished captions: the server reuses its saved source video,
   words and timestamps. recovery = { path, original }: only when the server no longer has the
   project; it is rebuilt from the original video and transcript, still without transcribing. */
export function rerender({ project, edits, settings: s, caps, onStage, recovery }) {
  const request = {
    project_id: project.id, base_version: project.version,
    style: s.style, fps: s.fps, font_size: s.fontSize, max_words: s.maxWords, position: s.position,
    text_color: s.textColor, highlight_color: s.highlightColor, font_name: s.fontName,
    edited_words: edits,
    ...(recovery ? {
      original_words: project.original.map(r => ({ id: r.id, word: r.text, start: r.start, end: r.end, c: r.c })),
      caption_times: project.captionTimes, language: project.language,
    } : {}),
  };
  return run('rerender', [recovery ? fileInput(recovery.path) : null, JSON.stringify(request)], caps, onStage);
}
