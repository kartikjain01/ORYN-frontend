/* The transcript as editable rows, one per word:
     { id: 'word_003', start, end, c, text }     a recognised word (c = its caption); '' = removed
     { id: 'new_1', text, inserted: true }       a word added by the user
   Recognised words and their timestamps are never changed. What was rendered and what is
   being edited are both "original + corrections", so corrections cannot add up to drift.
   Timing rules mirror the backend (studio/transcript_edits.py): keep both in step. */

const MIN_WORD = 0.04;
const INSERT_GAP = 0.15;
const INSERT_MAX = 0.4;
const JOINERS = /[\u200c\u200d]/;
const VIRAMA = /[\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d\u0dca]/;

export const cleanText = text => text.normalize('NFC').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
const tokens = text => cleanText(text).split(' ').filter(Boolean);

/* User-visible characters: matras and joined consonants are not counted. */
function textLength(text) {
  let n = 0, joined = false;
  for (const ch of text) {
    if (/\p{M}/u.test(ch) || JOINERS.test(ch)) { joined = joined || VIRAMA.test(ch); continue; }
    if (!joined) n += 1;
    joined = false;
  }
  return Math.max(1, n);
}

/* Older servers send no ids; they are assigned the same way here. */
export const createRows = transcript => transcript.map((w, i) => ({
  id: w.id || `word_${String(i + 1).padStart(3, '0')}`, start: w.start, end: w.end, c: w.c ?? null, text: w.word,
}));

/* Difference to the original, in the form the server expects. */
export function editsOf(original, rows) {
  const before = new Map(original.map(r => [r.id, cleanText(r.text)]));
  const edits = [];
  let after = null;
  for (const r of rows) {
    const text = cleanText(r.text);
    if (r.inserted) { if (text) edits.push({ id: r.id, text, after }); continue; }
    if (text !== before.get(r.id)) edits.push({ id: r.id, text });
    after = r.id;
  }
  return edits;
}

/* The rows an earlier session rendered: the inverse of editsOf. */
export function applyEdits(original, edits) {
  const texts = new Map(), added = new Map();
  for (const e of edits) {
    if (e.after === undefined) texts.set(e.id, e.text);
    else added.set(e.after, [...(added.get(e.after) || []), { id: e.id, text: e.text, inserted: true }]);
  }
  if (!edits.length) return original;
  return [...(added.get(null) || []), ...original.flatMap(r => [texts.has(r.id) ? { ...r, text: texts.get(r.id) } : r, ...(added.get(r.id) || [])])];
}

/* Ids of the rows that differ from the rendered transcript (including removed additions). */
export function changedIds(rendered, rows) {
  const changed = new Set();
  if (rendered === rows) return changed;
  const before = new Map(rendered.map(r => [r.id, cleanText(r.text)]));
  for (const r of rows) {
    if (cleanText(r.text) !== (before.get(r.id) ?? '')) changed.add(r.id);
    before.delete(r.id);
  }
  for (const [id, text] of before) if (text) changed.add(id);
  return changed;
}

function spread(parts, start, end) {
  const spare = end - start - MIN_WORD * parts.length;
  const total = parts.reduce((n, p) => n + textLength(p.word), 0);
  let t = start;
  parts.forEach((p, i) => {
    p.start = t;
    t = i === parts.length - 1 ? end : t + MIN_WORD + (Math.max(0, spare) * textLength(p.word)) / total;
    p.end = t;
  });
  return spare >= -1e-6;
}

/* Rows -> timed words for the live preview: { words: [{ row, word, start, end, c }], problem }.
   problem = id of a row holding more words than its time allows (the server refuses those). */
export function timedWords(rows, duration) {
  const spoken = rows.filter(r => !r.inserted);
  const words = [];
  let problem = null;
  let pending = [], spokenIndex = -1, current = null;
  const make = (r, c) => tokens(r.text).map(word => ({ row: r.id, word, c }));
  const check = (ok, row) => { if (!ok && !problem) problem = row; };

  const flush = () => {
    if (!current) return;
    const { row, before, added } = current;
    const next = spoken[spokenIndex + 1];
    const limit = next ? next.start : Math.max(row.end, duration || row.end);
    let parts = make(row, row.c), extra = added, end = row.end;
    if (before.length) {
      if (row.start >= INSERT_GAP * before.length) {
        check(spread(before, row.start - Math.min(row.start, INSERT_MAX * before.length), row.start), before[0].row);
        words.push(...before);
      } else parts = [...before, ...parts];
    }
    // A long phrase borrows from the following pause only when its interval is too short.
    end = Math.min(limit, Math.max(end, row.start + MIN_WORD * parts.length));
    if (extra.length && limit - end >= INSERT_GAP * extra.length) {
      check(spread(extra, end, end + Math.min(limit - end, INSERT_MAX * extra.length)), extra[0].row);
    } else if (extra.length) {
      parts = [...parts, ...extra];
      extra = [];
      end = limit;
    }
    if (parts.length > 1 || (parts.length && end !== row.end)) {
      check(spread(parts, row.start, end), parts[parts.length - 1].row);
    } else if (parts.length) Object.assign(parts[0], { start: row.start, end: row.end });
    words.push(...parts, ...extra);
  };

  for (const r of rows) {
    if (r.inserted) {
      const made = make(r, current ? current.row.c : spoken[0]?.c);
      if (current) current.added.push(...made); else pending.push(...made);
      continue;
    }
    flush();
    spokenIndex += 1;
    current = { row: r, before: pending, added: [] };
    pending = [];
  }
  flush();
  return { words, problem };
}

const srtTime = t => {
  const ms = Math.max(0, Math.round(t * 1000));
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

/* Only for servers that do not return an .srt file themselves. */
export const toSrt = groups => groups.map((g, i) => (
  `${i + 1}\n${srtTime(g[0].start)} --> ${srtTime(g[g.length - 1].end)}\n${g.map(w => w.word).join(' ')}\n`)).join('\n');
