import { useEffect, useRef, useState } from 'react';
import { Download, FolderOpen, MoreVertical, Play, Trash2, Type } from 'lucide-react';
import { Card, CardIcon } from './Card';
import { formatTime, styleName } from './captionConfig';

const created = ts => new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/* First frame of the video; falls back to an icon when the file is gone or not a video. */
function Thumb({ url, onDuration }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative w-16 h-11 rounded-lg overflow-hidden bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center shrink-0">
      <Type size={14} className="text-blue-600" aria-hidden="true" />
      {url && !failed && (
        <video src={`${url}#t=0.5`} preload="metadata" muted playsInline aria-hidden="true" tabIndex={-1} onError={() => setFailed(true)}
          onLoadedMetadata={e => { const d = e.currentTarget.duration; if (isFinite(d) && d > 0) onDuration(d); }}
          className="absolute inset-0 w-full h-full object-cover" />
      )}
    </div>
  );
}

function Menu({ file, onOpen, onDownload, onDelete }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = e => { if (e.key === 'Escape' || (e.type === 'mousedown' && !ref.current?.contains(e.target))) setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const item = 'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none';
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" aria-label={`Actions for ${file.name}`} aria-haspopup="menu" aria-expanded={open} onClick={() => { setConfirming(false); setOpen(o => !o); }}
        className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition-colors">
        <MoreVertical size={15} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 bottom-9 w-40 p-1 bg-white rounded-xl border border-slate-200 shadow-xl shadow-slate-200/60 z-30">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpen(file); }} className={`${item} text-slate-700 hover:bg-slate-50`}><Play size={13} aria-hidden="true" /> Open</button>
          <button type="button" role="menuitem" disabled={!file.url} onClick={() => { setOpen(false); onDownload(file); }} className={`${item} text-slate-700 hover:bg-slate-50`}><Download size={13} aria-hidden="true" /> Download</button>
          <button type="button" role="menuitem" disabled={!file.id} onClick={() => { if (!confirming) { setConfirming(true); return; } setOpen(false); onDelete(file); }}
            className={`${item} text-red-600 hover:bg-red-50 ${confirming ? 'bg-red-50' : ''}`}><Trash2 size={13} aria-hidden="true" /> {confirming ? 'Confirm delete' : 'Delete'}</button>
        </div>
      )}
    </div>
  );
}

export default function RecentFiles({ files, loading, onOpen, onDownload, onDelete, onDuration }) {
  return (
    <Card aria-label="Recent files">
      <div className="px-5 pt-5 pb-3 flex items-center gap-3"><CardIcon icon={FolderOpen} /><h2 className="text-[15px] font-bold text-slate-900">Recent Files</h2></div>
      <div className="px-3 pb-4">
        {loading ? (
          <div className="space-y-1 animate-pulse" aria-label="Loading recent files">
            {[1, 2, 3].map(i => <div key={i} className="flex items-center gap-3 px-2 py-2"><div className="w-16 h-11 rounded-lg bg-slate-100" /><div className="h-3 w-1/3 rounded bg-slate-100" /></div>)}
          </div>
        ) : !files.length ? (
          <div className="py-8 text-center">
            <FolderOpen size={26} className="mx-auto text-slate-300 mb-2" aria-hidden="true" />
            <p className="text-[13px] font-medium text-slate-600">No files yet</p>
            <p className="text-[12px] text-slate-500">Generated captions will appear here</p>
          </div>
        ) : (
          <ul>
            {files.slice(0, 4).map(f => (
              <li key={f.key} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 transition-colors">
                <Thumb key={f.url} url={f.url} onDuration={d => { if (!f.duration) onDuration(f, d); }} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-slate-800 truncate">{f.name}</p>
                  <p className="text-[11.5px] text-slate-500 truncate">{f.format} · {styleName(f.style)} · {created(f.timestamp)}</p>
                </div>
                {f.duration > 0 && <span className="text-[11.5px] font-medium text-slate-600 tabular-nums shrink-0">{formatTime(Math.max(1, Math.round(f.duration)))}</span>}
                <Menu file={f} onOpen={onOpen} onDownload={onDownload} onDelete={onDelete} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
