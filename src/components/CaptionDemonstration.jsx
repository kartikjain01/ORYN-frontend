import { Link } from 'react-router-dom';
import { EVIDENCE_SAMPLES, CAPTIONS, captionStyleNames, listNames } from '../config/productSpecs';

/* Genuine caption demonstration, shared by /caption-generation and the
   caption blog post. Every value comes from EVIDENCE_SAMPLES.captionDemo
   (real API responses). Nothing here is a mock-up: when the renderer
   fails, we say so instead of showing an example video. */
export default function CaptionDemonstration({ headingLevel = 'h3' }) {
  const demo = EVIDENCE_SAMPLES.captionDemo;
  const H = headingLevel;
  const hClass = 'text-[15px] font-semibold text-slate-800 mb-2';

  return (
    <div className="not-prose rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 text-left">
      <p className="text-[12.5px] text-slate-500 mb-5">
        Test conditions ({demo.testedOn}): we created the source video ourselves from an ORYN
        text-to-speech clip and a generated background, then sent it to the live ORYN caption
        service. The transcripts below are copied exactly from the service&apos;s response.
        Corrections were made by hand, as you would in the workspace transcript editor. Each test
        ran once; times include the server queue.
      </p>

      <H className={hClass}>1. Original source video</H>
      <p className="text-[12.5px] text-slate-600 mb-2">{demo.source.label}</p>
      <video
        controls
        playsInline
        preload="metadata"
        src={demo.source.src}
        className="w-full max-w-[220px] rounded-xl border border-slate-200 bg-slate-900 mb-6"
      >
        Your browser does not support embedded video.
      </video>

      <H className={hClass}>2. Generated transcripts and corrections</H>
      {demo.examples.map(ex => (
        <div key={ex.language} className="rounded-xl border border-slate-200/80 bg-white p-4 mb-4">
          <p className="text-[13px] font-semibold text-slate-800">{ex.language}</p>
          <p className="text-[12px] text-slate-500 mb-3">
            Input: {ex.input}. Detected language: {ex.detected}; reported confidence {ex.confidence};
            processing time {ex.processingSeconds} s.
          </p>
          {ex.audioSrc && <audio controls preload="none" src={ex.audioSrc} className="w-full mb-3" />}
          <dl className="grid gap-2 text-[13.5px] leading-[1.7]">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">ORYN transcript (unedited)</dt>
              <dd className="text-slate-800" lang={ex.detected}>{ex.transcribed}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">After manual correction</dt>
              <dd className="text-slate-800" lang={ex.detected}>{ex.spoken}</dd>
            </div>
          </dl>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-[12.5px] text-slate-600">
              <thead className="text-slate-700"><tr><th className="py-1 pr-3 font-semibold">Transcribed</th><th className="py-1 pr-3 font-semibold">Corrected to</th><th className="py-1 font-semibold">Reason</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {ex.corrections.map(c => (
                  <tr key={c.from}><td className="py-1 pr-3" lang={ex.detected}>{c.from}</td><td className="py-1 pr-3" lang={ex.detected}>{c.to}</td><td className="py-1">{c.why}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <H className={`${hClass} mt-6`}>3. Supported caption styles</H>
      <p className="text-[13.5px] text-slate-600 leading-[1.7] mb-6">
        A corrected transcript can be rendered in any of the {CAPTIONS.styleCount} styles:{' '}
        {listNames(captionStyleNames())}. The public demo offers {listNames(captionStyleNames(true))}.
        See the <Link to="/caption-generation" className="text-blue-600 underline underline-offset-2">caption styles table</Link> for
        where each style is available.
      </p>

      <H className={hClass}>4. Rendered captioned video</H>
      {demo.renderResult.ok ? null : (
        <div role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-900 leading-[1.7]">
          <p className="mb-2">
            Not shown yet. On {demo.testedOn} we tried to render this video in all{' '}
            {CAPTIONS.styleCount} styles and every attempt failed on the server before a video was
            produced:
          </p>
          <ul className="list-disc pl-5 mb-2">
            {demo.renderResult.errors.map(e => (
              <li key={e.step}>{e.styles}: failed at {e.step} (<code className="text-[12px]">{e.message}</code>)</li>
            ))}
          </ul>
          <p>
            We will publish the real rendered output once the renderer is fixed. Until then we are not
            showing a mock-up in its place.
          </p>
        </div>
      )}
    </div>
  );
}
