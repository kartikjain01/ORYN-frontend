/* What a caption project stores (projects.metadata.editor) so it can be opened again with its
   settings and transcript. Words are arrays [start, end, caption, text]: the list of recent
   files loads this for every entry, so it has to stay small. */
import { supabase } from '../../supabaseClient';
import { applyEdits, createRows, editsOf } from './transcriptModel';

export function packEditor({ settings, custom, chosenEngine, result }) {
  return {
    v: 1, style: settings.style, language: settings.language, engine: chosenEngine, fps: settings.fps, custom,
    engine_used: result.engineUsed, output_fps: result.outputFps, spoken: result.language,
    words: result.original.map(r => [r.start, r.end, r.c, r.text]),
    edits: editsOf(result.original, result.rendered),
    project: result.project,
  };
}

/* metadata -> the saved state, or null for files made before this was stored. */
export function unpackEditor(metadata) {
  const e = metadata?.editor;
  if (e?.v !== 1 || !e.words?.length) return null;
  const original = createRows(e.words.map(([start, end, c, word]) => ({ start, end, c, word })));
  return { ...e, original, rendered: applyEdits(original, e.edits || []) };
}

/* The generation this tab is waiting for, kept across a reload. Only for the user who started it. */
const PENDING = 'oryn-caption-job';
const PENDING_MS = 2 * 3600 * 1000;
const currentUser = async () => (await supabase.auth.getSession()).data.session?.user?.id || null;

export async function rememberPending(job) {
  const at = Date.now();
  try { sessionStorage.setItem(PENDING, JSON.stringify({ ...job, at, user: await currentUser() })); } catch { /* storage is blocked */ }
}

export function forgetPending() {
  try { sessionStorage.removeItem(PENDING); } catch { /* storage is blocked */ }
}

export async function readPending() {
  try {
    const job = JSON.parse(sessionStorage.getItem(PENDING));
    return job && Date.now() - job.at < PENDING_MS && job.user === await currentUser() ? job : null;
  } catch { return null; }
}
