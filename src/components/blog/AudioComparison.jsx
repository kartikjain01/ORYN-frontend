/* Accessible before/after audio comparison for blog articles.
   - Every player has a visible label and an aria-label.
   - preload="none": no audio is downloaded until the reader presses play.
   - The spoken words are given as a transcript, and each spectrogram has
     a text description, so the comparison is usable without audio or
     without seeing the images. */
export default function AudioComparison({ title, description, transcript, items, footnote }) {
  return (
    <figure className="not-prose my-8 rounded-2xl border border-line bg-card p-5 sm:p-6">
      <figcaption>
        <span className="block text-[15px] font-semibold text-fg">{title}</span>
        {description && <span className="mt-1 block text-[13.5px] leading-[1.7] text-fg-muted">{description}</span>}
      </figcaption>
      {transcript && (
        <p className="mt-3 text-[13px] text-fg-muted">
          <span className="font-semibold text-fg">Transcript (all clips):</span> &ldquo;{transcript}&rdquo;
        </p>
      )}
      <ul className="mt-4 grid gap-4 list-none! pl-0! mb-0!">
        {items.map(it => (
          <li key={it.label} className="mb-0! rounded-xl border border-line/70 bg-page p-4">
            <p className="mb-2! text-[13.5px] font-semibold text-fg">
              {it.label}
              {it.meta && <span className="ml-2 font-normal text-fg-muted">{it.meta}</span>}
            </p>
            <audio controls preload="none" src={it.src} aria-label={`${title}: ${it.label}`} className="w-full">
              <a href={it.src}>Download {it.label} (WAV)</a>
            </audio>
            {it.spectrogram && (
              <img
                src={it.spectrogram}
                alt={it.spectrogramAlt}
                width={988}
                height={328}
                loading="lazy"
                decoding="async"
                className="mt-3 h-auto w-full rounded-lg"
              />
            )}
          </li>
        ))}
      </ul>
      {footnote && <p className="mt-4 mb-0! text-[12.5px] leading-[1.7] text-fg-muted">{footnote}</p>}
    </figure>
  );
}
