/* Diagram of the ORYN voice editor processing chain, built as an ordered
   list (readable by screen readers and search engines, no image needed).
   Steps follow ORYN-backend/voice_editor/app/services/pipeline.py. */
const STEPS = [
  { name: 'Your recording', detail: 'MP3 or WAV upload, or a recording made in the browser' },
  { name: '1. Noise removal', detail: 'The mode you choose: Basic, Advanced or DeepFilter', highlight: true },
  { name: '2. Silence trimming', detail: 'Cuts silence at both ends and replaces each pause with 160 ms or 260 ms of digital silence' },
  { name: '3. Echo reduction', detail: 'Light spectral smoothing, scaled to how reverberant the audio is' },
  { name: '4. Compression', detail: 'Ratio and threshold chosen from the audio’s peak-to-average level' },
  { name: '5. Equalisation', detail: 'Rebalances bass (<180 Hz), mids and treble (>4 kHz)' },
  { name: '6. De-essing and breath control', detail: 'Click removal, de-essing (3.5–11 kHz), a light spectral gate, quieter breaths and a limiter' },
  { name: 'Final Polish (optional)', detail: 'Registered workspace only: presence, compression, RMS loudness target, limiter', optional: true },
  { name: 'Enhanced WAV', detail: '16-bit mono, 44.1 kHz' },
];

export default function ProcessingChainDiagram() {
  return (
    <figure className="not-prose my-8">
      <ol aria-label="ORYN voice editor processing chain" className="list-none! pl-0! mb-0! grid gap-2 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li
            key={s.name}
            className={`relative mb-0! rounded-xl border p-3.5 text-[13px] leading-[1.55] ${
              s.highlight ? 'border-brand-500/50 bg-brand-100/60' : s.optional ? 'border-dashed border-line bg-card' : 'border-line bg-card'
            }`}
          >
            <span className="block font-semibold text-fg">{s.name}</span>
            <span className="mt-0.5 block text-fg-muted">{s.detail}</span>
            {i < STEPS.length - 1 && <span aria-hidden="true" className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 text-fg-muted sm:hidden">↓</span>}
          </li>
        ))}
      </ol>
      <figcaption className="mt-3 text-[12.5px] text-fg-muted">
        Figure: the processing chain, read left to right and top to bottom. Only step 1 changes with the
        mode; every file goes through steps 2–6. The dashed step is optional.
      </figcaption>
    </figure>
  );
}
