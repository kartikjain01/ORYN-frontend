import { useState } from 'react';
import { Cpu, Languages, Loader2, Palette } from 'lucide-react';
import { Card, CardIcon } from './Card';
import Dropdown from './Dropdown';
import { ENGINES, FRAME_RATES, LANGUAGES } from './captionConfig';

const STAGE_LABEL = {
  uploading: 'Uploading', preparing: 'Preparing AI Engine', transcribing: 'Transcribing',
  generating: 'Generating Captions', rendering: 'Rendering Video', finalising: 'Finalising Video',
  applying: 'Applying Changes', timing: 'Updating Timing', animating: 'Preparing Animations',
};

const STATUS_LABEL = {
  error: 'Retry', done: '✓ Generated', updated: '✓ Updated', changed: 'Re-render Captions',
  rerenderFailed: 'Retry Re-render', retranscribe: 'Regenerate Captions',
};

/* Options are enabled by what the server reports, never by a fixed list. */
function withSupport(options, support, status, value) {
  return options.map(o => {
    if (status !== 'ready') return { ...o, disabled: o.value !== value };
    const s = support[o.value];
    return s?.available ? o : { ...o, disabled: true, desc: s?.reason || o.desc };
  });
}

function supportNote(options, support, status, onRetry, what) {
  if (status === 'loading') return { text: 'Checking the available options…' };
  if (status === 'error') return { text: 'Could not reach the caption server.', onRetry };
  if (options.every(o => support[o.value]?.available)) return null;
  return { text: options.some(o => support[o.value]?.reason) ? 'Some options are unavailable right now.' : `This caption server does not support choosing the ${what}.`, onRetry };
}

function Tabs({ tabs, value, onChange }) {
  const index = tabs.findIndex(t => t.id === value);
  const onKeyDown = e => {
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = tabs[(index + dir + tabs.length) % tabs.length];
    onChange(next.id);
    document.getElementById(`caption-tab-${next.id}`)?.focus();
  };
  return (
    <div role="tablist" aria-label="Caption settings" onKeyDown={onKeyDown} className="relative grid grid-cols-3 p-1 rounded-xl bg-slate-100">
      <div aria-hidden="true" className="absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-white shadow-[0_1px_4px_rgba(15,23,42,0.12)] transition-transform duration-[220ms] ease-out"
        style={{ transform: `translateX(${index * 100}%)` }} />
      {tabs.map(t => (
        <button key={t.id} id={`caption-tab-${t.id}`} type="button" role="tab" aria-selected={t.id === value} aria-controls={`caption-panel-${t.id}`}
          tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)}
          className={`relative h-8 rounded-lg text-[12.5px] font-semibold transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${t.id === value ? 'text-blue-700' : 'text-slate-600 hover:text-slate-800'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* tabs: [{ id, label, content }]. All panels stay mounted so scroll position and edits survive switching.
   status: 'idle' | a key of STATUS_LABEL | a key of STAGE_LABEL. rerendering: status is a stage of an update. */
export default function SettingsPanel({
  className, styleLabel, language, onLanguage, engine, onEngine, fps, onFps, caps, onRetryCaps, tabs, status, rerendering, uploadFraction, canGenerate, onGenerate, note, noteIsError,
}) {
  const [tab, setTab] = useState(tabs[0].id);
  const busy = rerendering || status in STAGE_LABEL;
  const label = rerendering ? 'Re-rendering...' : STAGE_LABEL[status] || STATUS_LABEL[status] || 'Generate Captions';
  const complete = status === 'done' || status === 'updated';

  return (
    <Card className={`flex flex-col ${className}`} aria-label="Settings and styles">
      <div className="px-5 pt-5 shrink-0 space-y-4">
        <div className="flex items-center gap-3 min-w-0">
          <CardIcon icon={Palette} />
          <h2 className="text-[15px] font-bold text-slate-900 shrink-0">Settings & Styles</h2>
          <span className="ml-auto min-w-0 truncate px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold">{styleLabel}</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Dropdown label="Caption Language" icon={Languages} value={language} options={LANGUAGES} onChange={onLanguage} disabled={busy} />
          <Dropdown label="AI Engine" icon={Cpu} value={engine} onChange={onEngine} disabled={busy} alignRight
            options={withSupport(ENGINES, caps.engines, caps.status, engine)}
            note={supportNote(ENGINES, caps.engines, caps.status, onRetryCaps, 'AI engine')} />
        </div>
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
      </div>

      <div className="relative flex-1 min-h-0 mt-3">
        {tabs.map(t => (
          <div key={t.id} id={`caption-panel-${t.id}`} role="tabpanel" aria-labelledby={`caption-tab-${t.id}`} hidden={t.id !== tab}
            className="absolute inset-0 overflow-y-auto caption-scroll px-5 pt-1 pb-4">
            {t.content}
          </div>
        ))}
      </div>

      <div className="px-5 py-4 border-t border-slate-100 shrink-0">
        {note && <p className={`mb-2.5 text-[11.5px] leading-snug ${noteIsError ? 'text-red-600' : 'text-slate-600'}`} role="status">{note}</p>}
        <div className="grid grid-cols-2 gap-3 items-end">
          <Dropdown label="Export Frame Rate" value={fps} onChange={onFps} disabled={busy} up inlineDesc
            options={withSupport(FRAME_RATES, caps.fps, caps.status, fps)}
            note={supportNote(FRAME_RATES, caps.fps, caps.status, onRetryCaps, 'frame rate')} />
          <button type="button" onClick={onGenerate} disabled={busy || !canGenerate} aria-busy={busy}
            className="h-10 px-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[12.5px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.3)] flex items-center justify-center gap-2 outline-none transition-all duration-200 enabled:hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:shadow-none data-[dim=true]:opacity-50 data-[complete=true]:from-emerald-600 data-[complete=true]:to-emerald-600 data-[complete=true]:shadow-none data-[complete=true]:opacity-100"
            data-dim={!busy && !canGenerate && !complete} data-complete={complete}>
            {busy && <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />}
            <span className="truncate" aria-live="polite">{label}</span>
          </button>
        </div>
        {busy && (
          <div className="mt-3 h-1 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-label={label}
            {...(status === 'uploading' ? { 'aria-valuenow': Math.round(uploadFraction * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 } : {})}>
            <div className={`h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 ${status === 'uploading' ? 'transition-[width] duration-200' : 'w-1/3 caption-indeterminate'}`}
              style={status === 'uploading' ? { width: `${uploadFraction * 100}%` } : undefined} />
          </div>
        )}
      </div>
    </Card>
  );
}
