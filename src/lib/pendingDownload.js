const KEY = 'oryn_pending_download';

export function savePendingDownload(url, tool, meta = {}) {
  if (!url) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ url, tool, meta, ts: Date.now() }));
  } catch {}
}

export function getPendingDownload() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (Date.now() - data.ts > 30 * 60 * 1000) {
      localStorage.removeItem(KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function clearPendingDownload() {
  try { localStorage.removeItem(KEY); } catch {}
}
