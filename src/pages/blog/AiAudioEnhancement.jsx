import BlogPost from './BlogPost';
import { VOICE_EDITOR, EDITOR_MODES, EVIDENCE_SAMPLES } from '../../config/productSpecs';

const meta = {
  slug: 'ai-audio-enhancement-guide',
  title: 'AI Audio Enhancement: How to Clean Up a Recording',
  description: 'How AI and DSP audio enhancement reduces background noise, hum and silence, with a real before-and-after test from ORYN Engine and an honest look at its limits.',
  date: 'September 15, 2026',
  dateISO: '2026-09-15',
  readTime: '7 min read',
  category: 'Audio Enhancement',
};

export default function AiAudioEnhancement() {
  return (
    <BlogPost meta={meta}>
      <p>
        You recorded what you thought was a clean take, but on playback there is a hum from the air
        conditioner, echo from bare walls and long gaps between sentences. Audio enhancement tools
        can reduce many of these problems. Knowing how they work helps you choose the right
        settings and recognise when you need to re-record.
      </p>

      <h2>Why Audio Quality Matters</h2>
      <p>
        Listeners tend to notice audio problems quickly. Constant hiss, hum or echo is tiring to
        listen to and distracts from what you are saying. Most creators do not have acoustically
        treated rooms, so some cleanup after recording is a normal part of production.
      </p>

      <h2>What Enhancement Can Help With</h2>

      <h3>Background Noise</h3>
      <p>
        Steady noise from fans, air conditioning and computers is the easiest kind to reduce.
        Traditional spectral noise reduction estimates the noise and subtracts it from the signal.
        Neural models such as DeepFilterNet are trained to separate speech from noise and can handle
        less predictable sounds. Intermittent noises, such as dishes clattering or doors closing,
        remain difficult to remove, especially when they overlap with speech.
      </p>

      <h3>Mains Hum</h3>
      <p>
        Electrical hum sits at 50 Hz or 60 Hz, depending on your country, and can be removed with
        narrow notch filters that leave most of the voice untouched.
      </p>

      <h3>Room Echo</h3>
      <p>
        Echo reduction can make a recording sound drier, but strong room reverb is hard to remove
        without side effects. Recording closer to the microphone, in a room with soft furnishings,
        usually helps more than any processing.
      </p>

      <h3>Silence and Uneven Levels</h3>
      <p>
        Silence trimming removes dead air at the start and end of a recording. Compression and
        normalisation reduce the difference between loud and quiet passages, so listeners do not
        have to keep adjusting the volume.
      </p>

      <h2>How DeepFilterNet Works</h2>
      <p>
        DeepFilterNet is an open-source neural network for speech enhancement. It works on the
        spectrogram of the audio, in two stages: one stage shapes the broad spectral envelope, and
        the other refines the fine harmonic detail of the voice. This design is intended to
        suppress noise while keeping speech natural. In ORYN Engine it powers the DeepFilter
        processing mode, which is available in the registered workspace.
      </p>

      <h2>ORYN Engine&apos;s Processing Chain</h2>
      <p>Every file processed by the ORYN voice editor goes through these steps:</p>
      <ol>
        <li>
          <strong>Noise removal</strong>, using the selected mode:
          <ul>
            {EDITOR_MODES.map(m => (
              <li key={m.id}><strong>{m.name}</strong> — {m.desc}</li>
            ))}
          </ul>
        </li>
        {VOICE_EDITOR.pipelineSteps.map(step => (
          <li key={step}><strong>{step}</strong></li>
        ))}
        <li>
          <strong>Final polish (optional, registered workspace)</strong> — Presence and brightness
          adjustment, further compression and a loudness target.
        </li>
      </ol>

      <h2>A Real Before-and-After Test</h2>
      <p>
        To show what the processing actually does, we created a test file on 18 December 2026. We
        took a clean clip generated with ORYN&apos;s own text-to-speech, added synthetic pink noise
        and a 50 Hz hum, and processed the same file once with each mode on the live ORYN backend.
        No other editing was applied. Listen and judge for yourself.
      </p>
      <p><strong>{EVIDENCE_SAMPLES.editorSource.label}</strong></p>
      <audio controls preload="none" src={EVIDENCE_SAMPLES.editorSource.src} className="mb-5 w-full" />
      {EVIDENCE_SAMPLES.editorOutputs.map(o => (
        <div key={o.mode}>
          <p><strong>Processed with {o.mode} mode</strong></p>
          <audio controls preload="none" src={o.src} className="mb-5 w-full" />
        </div>
      ))}
      <p>
        <strong>Test conditions:</strong> 5.2-second mono source at 24 kHz. Each output was returned
        as 44.1 kHz mono {VOICE_EDITOR.outputFormat} and is about 0.8 seconds shorter, because the
        chain trims silence. Processing took about 3 seconds in Advanced mode and 5 seconds in
        DeepFilter mode. The Basic run took 25 seconds because it was the first request after the
        server had been idle. These timings come from a single short clip and will vary with file
        length and server load. Synthetic noise is easier to remove than real-world noise, so expect
        results on your own recordings to differ.
      </p>

      <h2>Tips for Better Results</h2>
      <ul>
        <li>
          <strong>Start with the best recording you can</strong> — Enhancement works with what you
          give it. A slightly noisy recording in a quiet room will clean up far better than one made
          next to traffic.
        </li>
        <li>
          <strong>Keep a consistent distance from the microphone</strong> — Consistent input gives
          more natural results than relying on compression to even it out.
        </li>
        <li>
          <strong>Avoid plosives</strong> — Use a pop filter or angle the microphone slightly. Pops
          on &ldquo;p&rdquo; and &ldquo;b&rdquo; sounds are hard to repair.
        </li>
        <li>
          <strong>Process once</strong> — Running the same file through enhancement several times
          adds artefacts.
        </li>
      </ul>

      <h2>When Enhancement Isn&apos;t Enough</h2>
      <p>
        Noise reduction may affect parts of the original speech. Severe distortion, clipping and
        overlapping speakers may not be fully recoverable. Clipping removes the waveform peaks
        permanently, and very quiet recordings have so much noise relative to the voice that cleanup
        is limited. If the speech is hard to understand in the original, re-recording is usually the
        better option.
      </p>
    </BlogPost>
  );
}
