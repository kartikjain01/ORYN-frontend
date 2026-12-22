import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

/* One media clock shared by the player, waveform, live captions and transcript.
   Subscribers select a value, so only what changed re-renders. */
function createClock() {
  let state = { time: 0, duration: 0, playing: false, volume: 1, muted: false };
  const listeners = new Set();
  return {
    get: () => state,
    set: patch => { state = { ...state, ...patch }; listeners.forEach(l => l()); },
    subscribe: l => { listeners.add(l); return () => listeners.delete(l); },
  };
}

export function useClock(clock, selector) {
  return useSyncExternalStore(clock.subscribe, () => selector(clock.get()));
}

export function usePlayer() {
  const videoRef = useRef(null);
  const [clock] = useState(createClock);
  const resume = useRef(null);
  const frame = useRef(0);

  const api = useMemo(() => {
    const tick = () => {
      const v = videoRef.current;
      if (!v) return;
      clock.set({ time: v.currentTime });
      if (!v.paused && !v.ended) frame.current = requestAnimationFrame(tick);
    };
    return {
      clock,
      toggle: () => {
        const v = videoRef.current;
        if (!v) return;
        if (v.paused) v.play().catch(() => {});
        else v.pause();
      },
      seek: t => {
        const v = videoRef.current;
        if (!v) return;
        v.currentTime = Math.max(0, Math.min(v.duration || 0, t));
        clock.set({ time: v.currentTime });
      },
      setVolume: volume => {
        const v = videoRef.current;
        if (!v) return;
        v.volume = volume;
        v.muted = volume === 0;
      },
      toggleMute: () => { const v = videoRef.current; if (v) v.muted = !v.muted; },
      // The source video and the rendered result share one element: keep the position when swapping.
      keepPosition: () => { const s = clock.get(); resume.current = { time: s.time, playing: s.playing }; },
      reset: () => { resume.current = null; clock.set({ time: 0, duration: 0, playing: false }); },
      events: {
        onLoadedMetadata: e => {
          const v = e.currentTarget;
          if (isFinite(v.duration)) clock.set({ duration: v.duration });
          v.volume = clock.get().volume;
          const r = resume.current;
          resume.current = null;
          if (r) {
            v.currentTime = Math.min(r.time, v.duration || r.time);
            if (r.playing) v.play().catch(() => {});
          }
        },
        onPlay: () => { clock.set({ playing: true }); cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(tick); },
        onPause: e => clock.set({ playing: false, time: e.currentTarget.currentTime }),
        onEnded: e => clock.set({ playing: false, time: e.currentTarget.currentTime }),
        onSeeked: e => clock.set({ time: e.currentTarget.currentTime }),
        onVolumeChange: e => clock.set({ volume: e.currentTarget.volume, muted: e.currentTarget.muted }),
      },
    };
  }, [clock]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return [videoRef, api];
}

const BARS = 120;
const MAX_DECODE_BYTES = 120 * 1024 * 1024; // decoding loads the whole file into memory

/* Real audio peaks of the uploaded file: null = decoding, [] = not available. */
export function useWaveform(file) {
  const [result, setResult] = useState({ file: null, peaks: null });

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const done = peaks => { if (!cancelled) setResult({ file, peaks }); };
    (async () => {
      if (file.size > MAX_DECODE_BYTES) return done([]);
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      try {
        const audio = await ctx.decodeAudioData(await file.arrayBuffer());
        const raw = audio.getChannelData(0);
        const size = Math.max(1, Math.floor(raw.length / BARS));
        const step = Math.max(1, Math.floor(size / 400));
        const peaks = Array.from({ length: BARS }, (_, i) => {
          let max = 0;
          for (let j = i * size; j < (i + 1) * size && j < raw.length; j += step) max = Math.max(max, Math.abs(raw[j]));
          return max;
        });
        const top = Math.max(...peaks, 0.01);
        done(peaks.map(p => p / top));
      } catch { done([]); }
      finally { ctx.close().catch(() => {}); }
    })();
    return () => { cancelled = true; };
  }, [file]);

  return result.file === file ? result.peaks : null;
}
