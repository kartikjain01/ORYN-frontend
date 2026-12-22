import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, FileText, Loader2, Pencil, Plus, RefreshCw, RotateCcw, Undo2, X } from 'lucide-react';
import { useClock } from './usePlayer';
import { wordIndexAt } from './captionWords';

const focusRing = 'outline-none focus-visible:ring-2 focus-visible:ring-blue-400';
const quiet = `h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-[12px] font-semibold text-slate-700 bg-white ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-colors ${focusRing}`;
const primary = `h-8 px-3 inline-flex items-center gap-1.5 rounded-lg text-[12px] font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-600 shadow-[0_3px_10px_rgba(37,99,235,0.25)] disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed transition-opacity ${focusRing}`;
const rowBtn = `w-7 h-7 shrink-0 flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors ${focusRing}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const timestamp = t => {
  const ms = Math.round(t * 1000);
  return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
};

/* Moves only the transcript list, never the page. */
function reveal(row) {
  const list = row?.closest('[role=tabpanel]');
  if (!list) return;
  const box = list.getBoundingClientRect(), r = row.getBoundingClientRect();
  const top = box.top + list.querySelector('[data-transcript-header]').offsetHeight;
  if (r.top < top + 8 || r.bottom > box.bottom - 8) list.scrollTop += r.top - top - (box.bottom - top - r.height) / 2;
}

const Row = memo(function Row({ row, time, active, modified, problem, editing, follow, onText, onInsert, onRestore, onSeek }) {
  const ref = useRef(null);
  useEffect(() => { if (active && follow) reveal(ref.current); }, [active, follow]);
  const removed = !row.text.trim() && !row.inserted;

  return (
    <li ref={ref} data-row={row.id} aria-current={active || undefined}
      className={`grid grid-cols-[84px_minmax(0,1fr)] items-center gap-2 rounded-xl pl-1 pr-1 transition-colors ${active ? 'bg-blue-50' : ''}`}>
      <button type="button" onClick={() => onSeek(time)} title="Play from here"
        className={`h-7 px-1.5 rounded-lg text-left text-[11.5px] tabular-nums transition-colors hover:text-blue-600 ${active ? 'text-blue-600 font-semibold' : 'text-slate-500'} ${focusRing}`}>
        {timestamp(time)}
      </button>
      {editing ? (
        <div className="flex items-center gap-1 min-w-0 py-1">
          <div className="relative flex-1 min-w-0">
            <input value={row.text} onChange={e => onText(row.id, e.target.value)} maxLength={200} spellCheck={false} autoComplete="off"
              aria-label={`Word at ${timestamp(time)}`} aria-invalid={problem || undefined} placeholder={removed ? 'Removed' : 'New word'}
              onKeyDown={e => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                e.preventDefault();
                const inputs = [...e.currentTarget.closest('ul').querySelectorAll('input')];
                inputs[inputs.indexOf(e.currentTarget) + 1]?.focus();
              }}
              className={`w-full h-9 pl-3 pr-7 rounded-[11px] bg-white text-[13.5px] text-slate-900 placeholder:text-slate-400 placeholder:italic border outline-none transition-[border-color,box-shadow] focus:ring-2 ${problem ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-100'}`} />
            {modified && <span role="img" aria-label="Modified" title="Modified" className="absolute right-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-blue-500 pointer-events-none" />}
          </div>
          <button type="button" className={rowBtn} onClick={() => onInsert(row.id)} aria-label="Add a word after this one" title="Add a word after this one"><Plus size={14} /></button>
          {modified && !row.inserted
            ? <button type="button" className={rowBtn} onClick={() => onRestore(row.id)} aria-label="Undo this change" title="Undo this change"><Undo2 size={13} /></button>
            : <button type="button" className={rowBtn} onClick={() => onText(row.id, null)} aria-label="Remove this word" title="Remove this word"><X size={14} /></button>}
        </div>
      ) : (
        <p className={`min-w-0 py-1.5 text-[13.5px] leading-6 break-words ${active ? 'text-blue-700 font-semibold' : 'text-slate-800'}`}>
          {row.text}
          {modified && <span role="img" aria-label="Modified" title="Modified" className="inline-block align-middle ml-2 w-1.5 h-1.5 rounded-full bg-blue-500" />}
        </p>
      )}
      {editing && problem && <p role="alert" className="col-start-2 pb-1 text-[11.5px] text-red-600">Too many words for the time available here. Use fewer words.</p>}
    </li>
  );
});

/* rows / timed: see transcriptModel.js. renderState: null | 'rendering' | 'failed' | 'updated'. */
export default function TranscriptTab({
  rows, timed, problem, changed, stats, clock, editing, busy, renderState, stageMessage, canRerender, resettable,
  onEdit, onText, onInsert, onRestore, onSeek, onCancel, onReset, onRerender,
}) {
  const [confirming, setConfirming] = useState(false);
  const focusId = useRef(null);
  const list = useRef(null);
  const open = editing || changed.size > 0 || renderState === 'rendering' || renderState === 'failed';

  const activeId = useClock(clock, s => {
    if (!s.playing && s.time <= 0) return null;
    const i = wordIndexAt(timed, s.time);
    return i >= 0 && s.time <= timed[i].end + 0.6 ? timed[i].row : null;
  });
  const playing = useClock(clock, s => s.playing);
  const times = useMemo(() => {
    const spoken = new Map();
    for (const w of timed) if (!spoken.has(w.row)) spoken.set(w.row, w.start);
    const m = new Map();
    let last = 0;
    for (const r of rows) {
      last = r.start ?? spoken.get(r.id) ?? last; // recognised words always show their own timestamp
      m.set(r.id, last);
    }
    return m;
  }, [rows, timed]);

  const insert = useCallback(id => { focusId.current = onInsert(id); }, [onInsert]);
  useEffect(() => {
    if (!focusId.current) return;
    list.current?.querySelector(`[data-row="${focusId.current}"] input`)?.focus();
    focusId.current = null;
  }, [rows]);

  if (!rows.length) {
    return (
      <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-6">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mb-3"><FileText size={20} aria-hidden="true" /></div>
        <p className="text-[13px] text-slate-600 max-w-[260px]">Your transcript will appear here once captions are generated.</p>
      </div>
    );
  }

  let actions;
  if (confirming && !busy) {
    actions = (
      <>
        <button type="button" className={quiet} onClick={() => setConfirming(false)}>Keep edits</button>
        <button type="button" className={primary} onClick={() => { setConfirming(false); onReset(); }}>Reset</button>
      </>
    );
  } else if (open) {
    actions = (
      <>
        <button type="button" className={quiet} disabled={busy} onClick={onCancel}>Cancel</button>
        <button type="button" className={primary} disabled={busy || !canRerender} aria-busy={renderState === 'rendering'} onClick={onRerender}>
          {renderState === 'rendering' ? <><Loader2 size={13} className="animate-spin" aria-hidden="true" /> Re-rendering...</>
            : <><RefreshCw size={13} aria-hidden="true" /> {renderState === 'failed' ? 'Retry Re-render' : 'Re-render'}</>}
        </button>
      </>
    );
  } else {
    actions = (
      <>
        <button type="button" className={quiet} disabled={busy || !resettable} onClick={() => setConfirming(true)}><RotateCcw size={13} aria-hidden="true" /> Reset</button>
        {renderState === 'updated' && <span className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg text-[12px] font-semibold text-emerald-700 bg-emerald-50"><Check size={13} aria-hidden="true" /> Updated</span>}
        <button type="button" className={quiet} disabled={busy} onClick={onEdit}><Pencil size={12} aria-hidden="true" /> Edit Transcript</button>
      </>
    );
  }
  const line = confirming && !busy ? 'Restore the original AI transcript? Your corrections will be removed.'
    : renderState === 'rendering' ? stageMessage
    : renderState === 'failed' ? 'Unable to update captions. Your changes are saved in this editor. Please try again.'
    : changed.size ? `${plural(changed.size, 'word')} modified`
    : `${plural(stats.words, 'word')} · ${plural(stats.captions, 'caption')} · ${stats.duration.toFixed(1)}s`;

  return (
    <div>
      <div data-transcript-header className="sticky top-0 z-10 -mx-5 -mt-1 px-5 pt-1 pb-2.5 bg-white border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 min-h-8">
          <h3 className="mr-auto text-[13.5px] font-bold text-slate-900">{open ? 'Editing Transcript' : 'Transcript'}</h3>
          {actions}
        </div>
        <p role="status" className={`mt-1 text-[11.5px] leading-snug ${renderState === 'failed' ? 'text-red-600' : changed.size && !busy ? 'text-blue-700 font-medium' : 'text-slate-500'}`}>{line}</p>
      </div>
      <fieldset disabled={busy} className="min-w-0 pt-1.5">
        <ul ref={list} aria-label="Transcript words">
          {rows.map(r => ((r.text.trim() || open) && (
            <Row key={r.id} row={r} time={times.get(r.id)} active={r.id === activeId} modified={changed.has(r.id)} problem={r.id === problem}
              editing={open} follow={playing && !open} onText={onText} onInsert={insert} onRestore={onRestore} onSeek={onSeek} />
          )))}
        </ul>
      </fieldset>
    </div>
  );
}
