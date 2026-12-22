import { useEffect, useRef, useState } from 'react';
import { AudioWaveform, Download, Maximize2, Pause, Play, Plus, RotateCw, SkipBack, SkipForward, Upload, Video, Volume1, Volume2, VolumeX } from 'lucide-react';
import { Card, CardIcon } from './Card';
import { useClock, useWaveform } from './usePlayer';
import { ACCEPTED, formatTime } from './captionConfig';

const iconBtn = 'w-8 h-8 shrink-0 flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition-colors';
const smallBtn = 'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-semibold text-slate-700 ring-1 ring-slate-200 bg-white hover:ring-slate-300 hover:bg-slate-50 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-50 disabled:pointer-events-none transition-colors';

/* Largest box with the given aspect ratio inside the element. */
function useFit(ref, aspect) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ width: e.contentRect.width, height: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  const width = Math.min(box.width, box.height * aspect);
  return { width, height: width / aspect };
}

function Stage({ stageRef, videoRef, player, src, rotation, renderOverlay, badge }) {
  const [aspect, setAspect] = useState(16 / 9);
  const sideways = rotation % 180 !== 0;
  const fit = useFit(stageRef, sideways ? 1 / aspect : aspect);
  const { onLoadedMetadata, ...events } = player.events;

  return (
    <div ref={stageRef} className="relative flex-1 min-h-[260px] rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center">
      <div className="relative overflow-hidden" style={{ width: fit.width, height: fit.height }} onClick={player.toggle}>
        <video ref={videoRef} src={src} playsInline preload="auto" data-caption-video
          className="absolute top-1/2 left-1/2 object-contain max-w-none"
          style={{
            width: sideways ? fit.height : fit.width, height: sideways ? fit.width : fit.height,
            transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
          }}
          onLoadedMetadata={e => {
            const v = e.currentTarget;
            if (v.videoWidth && v.videoHeight) setAspect(v.videoWidth / v.videoHeight);
            onLoadedMetadata(e);
          }}
          {...events} />
        {renderOverlay?.(fit.width, fit.height)}
      </div>
      {badge && <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-medium pointer-events-none">{badge}</span>}
    </div>
  );
}

function Controls({ player, stageRef, videoRef }) {
  const { clock } = player;
  const time = useClock(clock, s => Math.floor(s.time * 10) / 10);
  const duration = useClock(clock, s => s.duration);
  const playing = useClock(clock, s => s.playing);
  const volume = useClock(clock, s => (s.muted ? 0 : s.volume));
  const pct = duration ? Math.min(100, (time / duration) * 100) : 0;
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stageRef.current?.requestFullscreen) stageRef.current.requestFullscreen().catch(() => {});
    else videoRef.current?.webkitEnterFullscreen?.(); // iPhone only supports fullscreen on the video itself
  };

  return (
    <div className="mt-3 flex items-center gap-1 shrink-0">
      <button type="button" className={iconBtn} onClick={() => player.seek(clock.get().time - 5)} aria-label="Back 5 seconds" title="Back 5 seconds"><SkipBack size={15} /></button>
      <button type="button" className={`${iconBtn} text-slate-900`} onClick={player.toggle} aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" className="ml-0.5" />}
      </button>
      <button type="button" className={iconBtn} onClick={() => player.seek(clock.get().time + 5)} aria-label="Forward 5 seconds" title="Forward 5 seconds"><SkipForward size={15} /></button>
      <div className="relative flex-1 min-w-0 h-5 mx-2">
        <input type="range" min={0} max={duration || 0} step={0.1} value={time} onChange={e => player.seek(+e.target.value)} aria-label="Seek" aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
          className="peer absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
        <div className="absolute top-1/2 -translate-y-1/2 inset-x-0 h-1.5 rounded-full bg-slate-200 overflow-hidden peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400">
          <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600" style={{ width: `${pct}%` }} />
        </div>
        <div className="absolute top-1/2 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600 shadow" style={{ left: `${pct}%` }} />
      </div>
      <span className="text-[11px] text-slate-600 tabular-nums whitespace-nowrap">{formatTime(time)} / {formatTime(duration)}</span>
      <button type="button" className={iconBtn} onClick={player.toggleMute} aria-label={volume === 0 ? 'Unmute' : 'Mute'}><VolumeIcon size={15} /></button>
      <input type="range" min={0} max={1} step={0.05} value={volume} onChange={e => player.setVolume(+e.target.value)} aria-label="Volume" className="hidden @md:block w-16 h-1 accent-blue-600 cursor-pointer" />
      <button type="button" className={iconBtn} onClick={fullscreen} aria-label="Fullscreen"><Maximize2 size={14} /></button>
    </div>
  );
}

/* Drives the same media element as the player, so both always stay in sync. */
function AudioSource({ file, player, canReset, onNew }) {
  const { clock } = player;
  const peaks = useWaveform(file);
  const playing = useClock(clock, s => s.playing);
  const duration = useClock(clock, s => s.duration);
  const second = useClock(clock, s => Math.floor(s.time));
  const bars = peaks?.length ? peaks : Array(120).fill(0.12);
  const played = useClock(clock, s => (s.duration ? Math.round((s.time / s.duration) * bars.length) : 0));

  return (
    <div className="mt-3 pt-3 border-t border-slate-100 shrink-0">
      <div className="flex items-center gap-2 mb-2 min-h-8">
        <AudioWaveform size={14} className="text-blue-600" aria-hidden="true" />
        <h3 className="text-[13px] font-bold text-slate-900">Audio Source</h3>
        {peaks && !peaks.length && <span className="text-[11px] text-slate-500">Waveform not available for this file</span>}
        {canReset && (
          <button type="button" onClick={onNew} className="ml-auto inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition-colors">
            <Plus size={13} aria-hidden="true" /> New Caption
          </button>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={player.toggle} aria-label={playing ? 'Pause audio' : 'Play audio'}
          className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.3)] outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2">
          {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
        </button>
        <div aria-hidden="true" className="flex-1 min-w-0 h-9 flex items-center gap-px cursor-pointer"
          onClick={e => { const r = e.currentTarget.getBoundingClientRect(); player.seek(((e.clientX - r.left) / r.width) * duration); }}>
          {bars.map((p, i) => <div key={i} className={`flex-1 min-w-0 rounded-full ${i < played ? 'bg-blue-500' : 'bg-slate-300'}`} style={{ height: `${Math.max(8, p * 100)}%` }} />)}
        </div>
        <span className="text-[11px] text-slate-600 tabular-nums shrink-0">{formatTime(second)} / {formatTime(duration)}</span>
      </div>
    </div>
  );
}

function ExportMenu({ exporting, outdated, onExport }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = e => { if (e.key === 'Escape' || (e.type === 'mousedown' && !ref.current?.contains(e.target))) setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} disabled={exporting} onClick={() => setOpen(o => !o)}
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-600 shadow-[0_4px_12px_rgba(37,99,235,0.25)] outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 disabled:opacity-70 disabled:cursor-wait">
        <Download size={13} aria-hidden="true" /> {exporting ? 'Downloading...' : 'Export'}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-1.5 z-30 w-48 p-1 bg-white rounded-xl border border-slate-200 shadow-[0_8px_24px_rgba(15,23,42,0.12)]">
          {outdated && <p className="px-3 pt-2 pb-1.5 text-[11px] leading-snug text-amber-700">Previous version. Re-render to export your latest changes.</p>}
          {['MP4', 'SRT', 'ASS'].map(fmt => (
            <button key={fmt} type="button" role="menuitem" onClick={() => { setOpen(false); onExport(fmt); }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700">
              <Download size={12} aria-hidden="true" /> Download .{fmt.toLowerCase()}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PreviewPanel({
  className, file, src, videoRef, player, busy, result, rotation, onRotate, onFile, onNew, exporting, outdated, onExport, renderOverlay, badge, maxMB,
}) {
  const inputRef = useRef(null);
  const stageRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const browse = () => inputRef.current?.click();

  return (
    <Card className={`@container flex flex-col p-5 ${className}`} aria-label="Video preview"
      onDragOver={e => { e.preventDefault(); if (!busy) setDragging(true); }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
      onDrop={e => { e.preventDefault(); setDragging(false); if (!busy) onFile(e.dataTransfer.files?.[0]); }}>
      <input ref={inputRef} type="file" accept={ACCEPTED} className="hidden" aria-label="Video file"
        onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }} />

      <div className="flex items-center gap-3 mb-4 shrink-0">
        <CardIcon icon={Video} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold text-slate-900 truncate">Video Preview</h2>
          {file && <p className="text-[11.5px] text-slate-500 truncate" title={file.name}>{file.name}</p>}
        </div>
        {file && (
          <div className="flex items-center gap-2 shrink-0">
            {!result && (
              <button type="button" onClick={onRotate} className={smallBtn} aria-label="Rotate preview" title="Rotate the preview by 90°. The exported video keeps its original orientation.">
                <RotateCw size={13} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={browse} disabled={busy} className={smallBtn} title="Replace Video">
              <Upload size={13} aria-hidden="true" /><span className="sr-only @md:not-sr-only">Replace Video</span>
            </button>
            {result && <ExportMenu exporting={exporting} outdated={outdated} onExport={onExport} />}
          </div>
        )}
      </div>

      {!file ? (
        <div onClick={browse}
          className={`flex-1 min-h-[320px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center px-6 cursor-pointer transition-colors ${dragging ? 'border-blue-500 bg-blue-100/60' : 'border-blue-200 bg-blue-50/50 hover:border-blue-300 hover:bg-blue-50'}`}>
          <div aria-hidden="true" className="relative w-24 h-20 mb-5">
            <div className="absolute inset-x-2 top-1 bottom-2 rounded-2xl bg-blue-100 -rotate-6" />
            <div className="absolute inset-x-2 top-1 bottom-2 rounded-2xl bg-white border border-blue-200 shadow-[0_8px_20px_rgba(37,99,235,0.12)] flex flex-col items-center justify-center gap-2">
              <Play size={20} className="text-blue-500" fill="currentColor" />
              <span className="flex gap-1"><i className="w-5 h-1 rounded-full bg-slate-200" /><i className="w-7 h-1 rounded-full bg-blue-400" /></span>
            </div>
            <div className="absolute -right-1 -bottom-1 w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(37,99,235,0.35)]"><Upload size={16} /></div>
          </div>
          <p className="text-[15px] font-semibold text-slate-800">Drag and drop your video here</p>
          <button type="button" onClick={e => { e.stopPropagation(); browse(); }}
            className="mt-4 h-10 px-5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[13px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.3)] outline-none hover:-translate-y-0.5 transition-transform focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2">
            Choose Video
          </button>
          <p className="mt-4 text-[12px] text-slate-600">MP4, WebM, MOV or MKV · up to {maxMB} MB · up to 2 minutes</p>
        </div>
      ) : (
        <>
          <Stage stageRef={stageRef} videoRef={videoRef} player={player} src={src} rotation={rotation} renderOverlay={renderOverlay} badge={dragging ? 'Drop to replace this video' : badge} />
          <Controls player={player} stageRef={stageRef} videoRef={videoRef} />
          <AudioSource file={file} player={player} canReset={!!result && !busy} onNew={onNew} />
          {result && (
            <dl className="mt-3 flex flex-wrap gap-2 shrink-0">
              {[
                ['Language', result.language?.toUpperCase()],
                ['Words', result.stats.words],
                ['Captions', result.stats.captions],
                ['Duration', result.duration ? `${result.duration.toFixed(1)}s` : null],
              ].filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => (
                <div key={k} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-100 text-[11px]">
                  <dt className="text-slate-500">{k}</dt><dd className="font-bold text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      )}
    </Card>
  );
}
