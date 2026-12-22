import BlogPost from './BlogPost';
import { VOICE_EDITOR, EDITOR_MODES, listNames, formatSeconds } from '../../config/productSpecs';

const meta = {
  slug: 'ai-voice-editor-guide',
  title: 'AI Voice Editor: A Practical Guide to Cleaning Up Recordings',
  description: 'How to use ORYN Engine\'s voice editor to trim recordings, reduce background noise and choose a processing mode, plus what audio cleanup cannot fix.',
  date: 'October 22, 2026',
  dateISO: '2026-10-22',
  readTime: '6 min read',
  category: 'Voice Editor',
  sources: [
    { title: "DeepFilterNet: A Low Complexity Speech Enhancement Framework", publisher: "Schröter et al., arXiv 2110.05588", url: "https://arxiv.org/abs/2110.05588" },
    { title: "DeepFilterNet", publisher: "GitHub", url: "https://github.com/Rikorose/DeepFilterNet" },
  ],
};

export default function VoiceEditorGuide() {
  return (
    <BlogPost meta={meta}>
      <p>
        You have recorded a voiceover, but on playback there is fan noise, a low hum or a long
        silence before you start speaking. Fixing that in a full digital audio workstation means
        learning its interface first. A browser-based voice editor covers the common cases with a
        few settings.
      </p>
      <p>
        This guide explains what ORYN Engine&apos;s voice editor does, how to choose a processing
        mode, and where automatic cleanup reaches its limits.
      </p>

      <h2>What the ORYN Voice Editor Does</h2>
      <ul>
        <li>
          <strong>Trimming</strong> — In the registered workspace, select the part of the waveform
          you want to keep before you process it.
        </li>
        <li>
          <strong>Noise reduction</strong> — Choose a processing mode to reduce background noise
          (the modes are described below).
        </li>
        <li>
          <strong>Processing chain</strong> — After noise removal, every recording goes
          through: {listNames(VOICE_EDITOR.pipelineSteps).toLowerCase()}.
        </li>
        <li>
          <strong>Final polish (optional)</strong> — An extra pass in the registered workspace that
          adds presence and brightness, applies further compression and sets a consistent loudness.
        </li>
        <li>
          <strong>Before-and-after listening</strong> — Play the original and processed audio in
          the browser before you download.
        </li>
      </ul>
      <p>
        The editor does not change pitch, speed or emotion, and it does not regenerate individual
        words. For those changes, edit your script and regenerate it in Text to Speech or Voice
        Cloning.
      </p>

      <h2>Choosing a Processing Mode</h2>
      <ul>
        {EDITOR_MODES.map(m => (
          <li key={m.id}>
            <strong>{m.name}</strong>{m.demo ? '' : ' (registered workspace)'} — {m.desc}
          </li>
        ))}
      </ul>
      <p>
        Start with the gentlest mode that removes the noise you can hear. Stronger noise reduction
        can make speech sound thin or slightly robotic, especially on quiet consonants.
      </p>

      <h2>How to Edit a Recording in ORYN Engine</h2>
      <ol>
        <li>
          <strong>Add your audio</strong> — Upload {listNames(VOICE_EDITOR.inputFormats)} (up
          to {VOICE_EDITOR.maxUploadMB} MB, or {formatSeconds(VOICE_EDITOR.maxDurationSecondsRegistered)} in
          the registered workspace), or record in the browser.
        </li>
        <li>
          <strong>Trim (registered workspace)</strong> — Use the waveform to cut away the parts you do not need.
        </li>
        <li>
          <strong>Choose settings</strong> — Turn on noise removal and pick a mode.
        </li>
        <li>
          <strong>Process and compare</strong> — Listen to the original and processed versions.
          If speech sounds damaged, try a gentler mode.
        </li>
        <li>
          <strong>Download</strong> — Registered users can download the result (generated
          as {VOICE_EDITOR.outputFormat}).
        </li>
      </ol>

      <h2>Common Workflows</h2>

      <h3>Podcast Clean-Up</h3>
      <p>
        Process each speaker&apos;s track separately if you can. Noise reduction works best on a
        single voice, and you can choose a different mode for each track.
      </p>

      <h3>Voiceover for Video</h3>
      <p>
        Trim the dead air at the start and end, apply Basic mode to a reasonably quiet recording,
        and check the result on headphones before placing it in your video editor.
      </p>

      <h3>Phone or Laptop Recordings</h3>
      <p>
        Built-in microphones pick up fan and keyboard noise. Advanced or DeepFilter mode can reduce
        this, but the result will not sound like a recording made with a good microphone in a
        quiet room.
      </p>

      <h2>Limitations</h2>
      <p>
        Noise reduction may affect parts of the original speech. Severe distortion, clipping and
        overlapping speakers may not be fully recoverable. The most effective fix is still a quieter
        room and a microphone placed close to the speaker.
      </p>

      <h2>Tips for Better Results</h2>
      <ul>
        <li>Keep an untouched copy of the original recording</li>
        <li>Process once with suitable settings, rather than running the same file through several times</li>
        <li>Listen on headphones and on a phone speaker before you publish</li>
        <li>Record at a sensible level. Audio that is too quiet has more noise to remove, and audio that is too loud may clip.</li>
      </ul>
    </BlogPost>
  );
}
