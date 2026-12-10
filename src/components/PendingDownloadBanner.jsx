import { useState, useEffect, useRef } from 'react';
import { getPendingDownload, clearPendingDownload } from '../lib/pendingDownload';
import { createProject } from '../lib/db';
import { downloadName } from '../lib/api';
import { Download, X } from 'lucide-react';

const TOOL_LABELS = {
  tts: 'Text to Speech',
  clone: 'Voice Clone',
  editor: 'Voice Editor',
  caption: 'Caption',
};

const TOOL_DB_TYPES = {
  tts: 'tts',
  clone: 'voice_clone',
  editor: 'voice_editor',
  caption: 'captions',
};

const TOOL_EXT = {
  tts: 'wav',
  clone: 'wav',
  editor: 'wav',
  caption: 'mp4',
};

export default function PendingDownloadBanner() {
  const [pending, setPending] = useState(null);
  const saved = useRef(false);

  useEffect(() => {
    const data = getPendingDownload();
    if (!data) return;
    setPending(data);

    if (!saved.current) {
      saved.current = true;
      const dbType = TOOL_DB_TYPES[data.tool] || data.tool;
      const meta = data.meta || {};
      createProject({
        title: meta.title || `${TOOL_LABELS[data.tool] || 'Guest'} Output`,
        type: dbType,
        outputUrl: data.url,
        metadata: { ...meta, source: 'guest_demo' },
      }).catch(() => {});
    }
  }, []);

  if (!pending) return null;

  const handleDownload = async () => {
    try {
      const res = await fetch(pending.url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const ext = TOOL_EXT[pending.tool] || 'wav';
      const prefix = pending.tool === 'clone' ? 'clone' : (pending.tool === 'caption' ? 'captions' : pending.tool);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = downloadName(prefix, pending.meta?.title, ext);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(pending.url, '_blank');
    }
    clearPendingDownload();
    setPending(null);
  };

  const handleDismiss = () => {
    clearPendingDownload();
    setPending(null);
  };

  const label = TOOL_LABELS[pending.tool] || 'Generated';

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="rounded-2xl border border-brand-200 bg-white shadow-lg shadow-brand-100/40 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100">
            <Download size={18} className="text-brand-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-semibold text-slate-900">
              Your {label} file is ready
            </p>
            <p className="mt-0.5 text-[13px] text-slate-500">
              You generated this before signing up. It's been saved to your projects!
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-[12px] font-semibold text-white hover:bg-brand-500 transition-colors"
              >
                <Download size={14} />
                Download Now
              </button>
              <button
                onClick={handleDismiss}
                className="rounded-lg px-3 py-2 text-[12px] font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
