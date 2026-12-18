import BlogPost from './BlogPost';
import { CAPTIONS, CAPTION_STYLES, captionStyleNames, listNames, formatSeconds } from '../../config/productSpecs';

const meta = {
  slug: 'ai-captions-video',
  title: `How to Add AI Captions to Any Video (${CAPTIONS.styleCount} Styles)`,
  description: 'A practical guide to automatic video captions: why captions help viewers, how AI transcription works, and how to caption a video with ORYN Engine.',
  date: 'October 5, 2026',
  dateISO: '2026-10-05',
  readTime: '5 min read',
  category: 'Captions',
};

export default function AiCaptionsVideo() {
  return (
    <BlogPost meta={meta}>
      <p>
        Captions help viewers follow video content when they are unable to listen to the audio.
        People watch videos on public transport, in shared offices and late at night, and many
        viewers are deaf or hard of hearing. A written version of the dialogue keeps your message
        available in all of those situations.
      </p>
      <p>
        Writing captions by hand is slow: every line has to be typed and then timed against the
        audio. Automatic speech recognition removes most of that work, but the output still needs a
        human review before it is published. This guide explains how the process works and how to
        do it in ORYN Engine.
      </p>

      <h2>Why Captions Are Worth Adding</h2>
      <ul>
        <li>
          <strong>Accessibility</strong> — Captions make spoken content available to viewers who are
          deaf or hard of hearing, and to anyone watching in a noisy environment.
        </li>
        <li>
          <strong>Silent viewing</strong> — Captions can make short-form videos easier to
          understand, particularly when viewers are watching without sound.
        </li>
        <li>
          <strong>Search</strong> — Accessible transcripts and descriptive text may help search
          engines understand video content, but adding captions does not guarantee higher rankings.
        </li>
        <li>
          <strong>Comprehension</strong> — Captions provide a written representation of speech,
          which may help viewers follow dialogue and unfamiliar terminology.
        </li>
        <li>
          <strong>Accents and audio quality</strong> — When a speaker has an unfamiliar accent or
          the recording is imperfect, text on screen gives viewers a second way to follow along.
        </li>
      </ul>

      <h2>The Problem with Manual Captioning</h2>
      <p>
        Traditional captioning means either transcribing by hand, relying on a platform&apos;s
        built-in automatic captions (which usually offer little or no styling), or hiring a
        captioning service. For creators who publish frequently, manual transcription and timing
        quickly become the slowest part of the edit.
      </p>

      <h2>How AI Captioning Works</h2>
      <p>
        An automatic captioning tool runs a speech recognition model over the audio track. ORYN
        Engine uses {CAPTIONS.transcriptionEngine}, an implementation of the open-source Whisper
        speech recognition model. The pipeline has three stages:
      </p>
      <ol>
        <li>
          <strong>Transcription</strong> — The audio is converted to text, with a timestamp for each
          word.
        </li>
        <li>
          <strong>Grouping</strong> — Words are grouped into short caption lines so viewers are not
          shown too much text at once.
        </li>
        <li>
          <strong>Rendering</strong> — A visual style is applied and the captions are burned into the
          video, or written to a subtitle file.
        </li>
      </ol>

      <h2>Caption Accuracy</h2>
      <p>
        Automatic transcription accuracy depends on audio clarity, background noise, accents,
        overlapping speech and the supported transcription language. Generated captions should be
        reviewed before publication.
      </p>
      <p>
        Mixed-language speech is a known weak spot. In an internal test on 18 December 2026, we sent
        a short clip containing one English sentence followed by one Hindi sentence to ORYN&apos;s
        transcription service in auto-detect mode. It returned the English sentence correctly but
        left out the Hindi sentence. If your video mixes languages, select the language manually
        where possible and check the transcript line by line.
      </p>

      <h2>The {CAPTIONS.styleCount} Caption Styles in ORYN Engine</h2>
      <p>
        These are the caption templates available in the registered workspace. The public demo
        includes {CAPTIONS.demoStyleCount} of them: {listNames(captionStyleNames(true))}.
      </p>
      <ol>
        {CAPTION_STYLES.map(s => (
          <li key={s.id}><strong>{s.name}</strong> — {s.desc}</li>
        ))}
      </ol>
      <p>
        In the workspace you can also change caption position (top, centre or bottom), font, text
        and highlight colour, and the maximum number of words per caption line.
      </p>

      <h2>How to Add Captions with ORYN Engine</h2>
      <ol>
        <li>
          <strong>Upload your video</strong> — Supported formats are {listNames(CAPTIONS.inputFormats)}.
          In the registered workspace, videos can be up to {formatSeconds(CAPTIONS.registered.maxDurationSeconds)} long
          and {CAPTIONS.registered.maxUploadMB} MB. The public demo accepts videos up to {formatSeconds(CAPTIONS.demo.maxDurationSeconds)} and {CAPTIONS.demo.maxUploadMB} MB.
        </li>
        <li><strong>Choose a language</strong> — {listNames(CAPTIONS.languages)}.</li>
        <li><strong>Choose a style</strong> — Pick one of the templates above and adjust position, font and colours.</li>
        <li><strong>Generate and review</strong> — Watch the preview and read the transcript carefully.</li>
        <li><strong>Correct mistakes</strong> — In the registered workspace, edit misrecognised words in the transcript and re-render the video.</li>
        <li><strong>Export</strong> — Registered users can download {listNames(CAPTIONS.exportFormatsRegistered)}. The public demo is preview-only.</li>
      </ol>
      <p>
        Real screenshots and a rendered example video for this guide will be added once they have
        been produced with the live service.
      </p>

      <h2>Tips for Readable Captions</h2>
      <ul>
        <li>Keep captions to two lines at most, so viewers are not reading large blocks of text</li>
        <li>Use highlight colours sparingly, for key words only</li>
        <li>Position captions where platform buttons and overlays will not cover them</li>
        <li>Use the same style across a series so your videos look consistent</li>
        <li>Always review automatic captions before publishing, especially names, numbers and technical terms</li>
      </ul>
    </BlogPost>
  );
}
