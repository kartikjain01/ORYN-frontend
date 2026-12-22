import { Link } from 'react-router-dom';
import BlogPost from './BlogPost';
import AudioComparison from '../../components/blog/AudioComparison';
import ProcessingChainDiagram from '../../components/blog/ProcessingChainDiagram';
import TableOfContents from '../../components/blog/TableOfContents';
import { VOICE_EDITOR, EDITOR_MODES, EVIDENCE_SAMPLES, GUEST_DAILY_LIMITS, PLANS, listNames, formatSeconds } from '../../config/productSpecs';

const meta = {
  slug: 'ai-audio-enhancement-guide',
  title: 'AI Audio Enhancement: Clean Up Audio and Improve Voice Quality',
  seoTitle: 'AI Audio Enhancement: Clean Up Audio & Improve Voice Quality',
  description: "Learn how AI audio enhancement reduces unwanted noise and improves voice clarity. See practical recording tips and try ORYN Engine's online audio editor.",
  date: 'October 26, 2026',
  dateISO: '2026-10-26',
  readTime: '13 min read',
  category: 'Audio Enhancement',
  sources: [
    { title: 'DeepFilterNet: A Low Complexity Speech Enhancement Framework for Full-Band Audio based on Deep Filtering', publisher: 'Schröter et al., arXiv 2110.05588', url: 'https://arxiv.org/abs/2110.05588' },
    { title: 'DeepFilterNet: Perceptually Motivated Real-Time Speech Enhancement (DeepFilterNet3)', publisher: 'Schröter et al., arXiv 2305.08227', url: 'https://arxiv.org/abs/2305.08227' },
    { title: 'DeepFilterNet', publisher: 'GitHub', url: 'https://github.com/Rikorose/DeepFilterNet' },
    { title: 'noisereduce: noise reduction in Python using spectral gating', publisher: 'GitHub', url: 'https://github.com/timsainb/noisereduce' },
    { title: 'scipy.signal.butter', publisher: 'SciPy documentation', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.butter.html' },
    { title: 'scipy.signal.iirnotch', publisher: 'SciPy documentation', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.iirnotch.html' },
    { title: 'librosa.effects.trim', publisher: 'librosa 0.11.0 documentation', url: 'https://librosa.org/doc/0.11.0/generated/librosa.effects.trim.html' },
    { title: 'A Survey and an Extensive Evaluation of Popular Audio Declipping Methods', publisher: 'Záviška et al., arXiv 2007.07663', url: 'https://arxiv.org/abs/2007.07663' },
    { title: 'Utility frequency', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Utility_frequency', note: 'Background on 50 Hz and 60 Hz mains electricity' },
    { title: 'FFmpeg Filters Documentation', publisher: 'FFmpeg', url: 'https://ffmpeg.org/ffmpeg-filters.html', note: 'Used to build the test files and draw the spectrograms in this article' },
  ],
};

const SECTIONS = [
  { id: 'what-is-ai-audio-enhancement', title: 'What is AI audio enhancement?' },
  { id: 'how-it-works', title: 'How AI audio enhancement works' },
  { id: 'common-problems', title: 'Common audio problems' },
  { id: 'background-noise', title: 'Background noise reduction' },
  { id: 'mic-and-speech-clarity', title: 'Improving microphone and speech clarity' },
  { id: 'enhancement-vs-restoration', title: 'Audio enhancement versus restoration' },
  { id: 'how-to-use-oryn', title: 'How to enhance audio using ORYN Engine' },
  { id: 'before-and-after', title: 'Before-and-after audio comparison' },
  { id: 'processing-modes', title: 'Audio processing modes in ORYN' },
  { id: 'recording-practices', title: 'Best recording practices' },
  { id: 'limitations', title: 'Limitations' },
  { id: 'faq', title: 'Frequently asked questions' },
];
const H = ({ i }) => <h2 id={SECTIONS[i].id} className="scroll-mt-28">{SECTIONS[i].title}</h2>;

const S = EVIDENCE_SAMPLES.editorScenarios;
const modeByName = name => EDITOR_MODES.find(m => m.name === name);
const demoModes = EDITOR_MODES.filter(m => m.demo).map(m => m.name);

const FAQS = [
  {
    q: 'Is AI audio enhancement free in ORYN Engine?',
    a: `Yes. The public demo on the Voice Editor page processes up to ${GUEST_DAILY_LIMITS.editor} files a day in your browser with the ${listNames(demoModes)} modes, without an account. Downloading the result, the DeepFilter mode and Final Polish need a free account. ${PLANS.summary}`,
  },
  {
    q: 'Which mode should I choose?',
    a: 'Start with Basic for steady, light background noise. Try Advanced if you hear a low electrical hum or the noise is stronger. In the registered workspace, try DeepFilter when the noise changes over time. Compare the result with the original each time, because a stronger mode is not automatically better.',
  },
  {
    q: 'Why is my processed file shorter than the original?',
    a: 'Every mode runs a silence-trimming step that removes silence at the start and end and replaces each pause with 160 ms or 260 ms of silence. In our tests, 5–6 second clips came back 0.6 to 1.7 seconds shorter. If the audio must stay in sync with a video, do not replace the original track with the processed file without re-editing.',
  },
  {
    q: 'Can AI remove background music or a second speaker?',
    a: 'Not with ORYN Engine. Its modes are designed to reduce noise, not to separate one voice from music or from other voices. Overlapping speech and music are among the hardest cases for any enhancement tool.',
  },
  {
    q: 'Can it fix clipped or distorted audio?',
    a: 'No. Clipping cuts off the tops of the waveform, and that information is gone. Specialised declipping software can only estimate the missing part. ORYN has no declipping step; in our clipped test the distortion was still visible after processing. Re-record at a lower input gain if you can.',
  },
  {
    q: 'Will it make a cheap microphone sound like a studio microphone?',
    a: 'No. Processing can reduce noise and rebalance the tone, but it cannot add detail the microphone never captured. Microphone position and the room usually make a bigger difference than the microphone price.',
  },
  {
    q: 'What file formats are supported?',
    a: `Upload ${listNames(VOICE_EDITOR.inputFormats)} files up to ${VOICE_EDITOR.maxUploadMB} MB, or record in the browser. The registered workspace accepts recordings up to ${formatSeconds(VOICE_EDITOR.maxDurationSecondsRegistered)}. The result is a 16-bit mono 44.1 kHz ${VOICE_EDITOR.outputFormat} file.`,
  },
];

export default function AiAudioEnhancement() {
  return (
    <BlogPost meta={meta}>
      <p>
        You recorded a take you were happy with, but on playback there is a fan in the background, a
        low hum and a hollow, echoey sound. AI audio enhancement tools can reduce many of these
        problems, but not all of them. This guide explains how speech enhancement works, which
        problems it can fix, which it cannot, and how to get the best result from any tool,
        including the{' '}
        <Link to="/voice-editor">ORYN Engine Voice Editor</Link>.
      </p>
      <p>
        Everything ORYN-specific in this article was checked against the Voice Editor&apos;s source
        code and the live service on {S.testedOn}. The before-and-after examples are real outputs,
        made from test files we built ourselves.
      </p>

      <TableOfContents sections={SECTIONS} />

      <H i={0} />
      <p>
        AI audio enhancement, also called speech enhancement or AI audio cleanup, is processing that
        makes recorded speech clearer and more pleasant to listen to. It mainly reduces sounds you did
        not want: background noise, electrical hum, room echo, harsh &ldquo;s&rdquo; sounds and
        breaths. It also evens out volume and tone.
      </p>
      <p>
        The term covers two families of techniques. <strong>Neural speech enhancement</strong> uses a
        model trained on examples of clean and noisy speech, such as DeepFilterNet.{' '}
        <strong>Classical signal processing (DSP)</strong> uses filters and statistical noise
        estimates. Many &ldquo;AI audio enhancer&rdquo; tools, including ORYN Engine, combine both.
      </p>

      <H i={1} />
      <p>
        Most enhancement works on a <strong>spectrogram</strong>: a picture of the recording that
        shows how much energy there is at each frequency over time. Below is the spectrogram of the
        clean voice clip used in our tests. Time runs left to right, frequency (0–12 kHz) bottom to
        top, and brighter colours mean louder sound.
      </p>
      <figure className="not-prose my-6">
        <img
          src={S.clean.spectrogram}
          alt="Spectrogram of a clean 5-second speech clip: bright vertical bands where words are spoken, stacked horizontal lines for the harmonics of the voice, and dark gaps between words."
          width={988}
          height={328}
          loading="lazy"
          decoding="async"
          className="h-auto w-full rounded-xl"
        />
        <figcaption className="mt-2 text-[12.5px] text-fg-muted">
          Figure: spectrogram of the clean ORYN text-to-speech clip used as the starting point for every test below.
        </figcaption>
      </figure>
      <p>
        A noise-reduction algorithm decides, for each small time-and-frequency cell, how much of the
        energy is speech and how much is noise, then turns the noisy cells down. There are two main
        approaches:
      </p>
      <ul>
        <li>
          <strong>Spectral gating</strong> estimates a noise threshold for each frequency band and
          reduces anything below it. A <em>stationary</em> version assumes the noise stays the same;
          a <em>non-stationary</em> version keeps updating its estimate over time, which handles
          noise that drifts. ORYN&apos;s Basic and Advanced modes use the non-stationary spectral
          gating in the open-source noisereduce library.
        </li>
        <li>
          <strong>Neural enhancement</strong> learns what speech looks like from training data.
          DeepFilterNet first adjusts the broad spectral envelope of the sound, then applies a
          &ldquo;deep filter&rdquo; to refine the harmonic detail of the voice. Its authors report
          that the model runs in real time on a single notebook CPU core. ORYN&apos;s DeepFilter
          mode uses DeepFilterNet3.
        </li>
      </ul>

      <H i={2} />
      <p>Identify the problem before you choose a fix. This table summarises the most common ones:</p>
      <div className="not-prose my-6 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full text-left text-[13.5px] text-fg-muted">
          <thead className="bg-card text-fg">
            <tr><th scope="col" className="p-3 font-semibold">Problem</th><th scope="col" className="p-3 font-semibold">What it sounds like</th><th scope="col" className="p-3 font-semibold">Can enhancement help?</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr><td className="p-3 font-medium text-fg">Steady background noise</td><td className="p-3">Hiss, fan, air conditioning, computer hum</td><td className="p-3">Usually, yes. This is the easiest case.</td></tr>
            <tr><td className="p-3 font-medium text-fg">Mains hum</td><td className="p-3">A low, constant buzz at 50 Hz or 60 Hz</td><td className="p-3">Yes, with narrow notch filters.</td></tr>
            <tr><td className="p-3 font-medium text-fg">Changing noise</td><td className="p-3">Traffic, keyboard, people nearby</td><td className="p-3">Partly. Neural models handle it better than fixed filters.</td></tr>
            <tr><td className="p-3 font-medium text-fg">Room echo</td><td className="p-3">Hollow, distant, &ldquo;bathroom&rdquo; sound</td><td className="p-3">Only a little. Strong reverb is hard to remove.</td></tr>
            <tr><td className="p-3 font-medium text-fg">Harsh sibilance and breaths</td><td className="p-3">Piercing &ldquo;s&rdquo; sounds, loud inhales</td><td className="p-3">Yes, with a de-esser and breath reduction.</td></tr>
            <tr><td className="p-3 font-medium text-fg">Uneven volume</td><td className="p-3">Some words much louder than others</td><td className="p-3">Yes, with compression.</td></tr>
            <tr><td className="p-3 font-medium text-fg">Clipping</td><td className="p-3">Crackly, harsh distortion on loud words</td><td className="p-3">No. The lost waveform can only be estimated.</td></tr>
            <tr><td className="p-3 font-medium text-fg">Music or other voices</td><td className="p-3">Speech mixed with a song or another speaker</td><td className="p-3">Not with noise reduction. This needs source separation, which ORYN does not offer.</td></tr>
          </tbody>
        </table>
      </div>

      <H i={3} />
      <p>
        Background noise reduction works best on noise that is <strong>steady</strong> and{' '}
        <strong>quieter than the voice</strong>. Fans, air conditioning and hiss fit that description.
        Short, loud sounds that overlap a word, such as a door closing or a dog barking, are much
        harder, because the algorithm cannot turn them down without also turning down the speech.
      </p>
      <p>
        <strong>Hum</strong> is a special case. Mains electricity runs at 50 Hz or 60 Hz depending
        on the country, and badly grounded equipment can add a buzz at that frequency. A notch filter
        removes a very narrow band around the hum frequency and leaves most of the voice alone.
        ORYN&apos;s Advanced mode applies notches at both 50 Hz and 60 Hz, so you do not need to know
        which one your country uses. These notches remove only the fundamental, not its harmonics
        (100 Hz, 150 Hz and so on), so a strong buzz may still be audible afterwards.
      </p>
      <p>
        More noise reduction is not always better. Pushing it too far can make speech sound thin,
        watery or &ldquo;processed&rdquo;. A good rule is to use the gentlest setting that makes the
        noise stop being distracting.
      </p>

      <H i={4} />
      <p>
        After noise is reduced, a few standard steps make a voice sound clearer. They are what people
        usually mean by &ldquo;AI mic improvement&rdquo;:
      </p>
      <ul>
        <li><strong>High-pass filtering</strong> removes rumble below the voice, such as desk bumps and traffic.</li>
        <li><strong>Equalisation (EQ)</strong> rebalances the tone, often lifting the midrange where speech intelligibility lives.</li>
        <li><strong>Compression</strong> reduces the gap between loud and quiet words, so listeners do not keep reaching for the volume.</li>
        <li><strong>De-essing</strong> turns down harsh &ldquo;s&rdquo; and &ldquo;sh&rdquo; sounds.</li>
        <li><strong>Breath reduction</strong> lowers quiet, breathy passages between phrases.</li>
      </ul>
      <p>
        ORYN&apos;s Voice Editor runs all of these on every file (see the{' '}
        <a href="#processing-modes">processing chain</a> below). Processing cannot add detail a
        microphone never captured, and it cannot move the microphone closer to your mouth. If a
        platform asks for a specific loudness in LUFS, measure the finished file with a loudness
        meter. ORYN&apos;s optional Final Polish step targets an RMS level, which is a different
        measurement.
      </p>

      <H i={5} />
      <p>These two terms are often mixed up, but they describe different jobs:</p>
      <ul>
        <li>
          <strong>Enhancement</strong> removes or reduces things that should not be there, such as
          noise, hum and echo, and improves balance. The speech itself is already present and only
          needs to be easier to hear.
        </li>
        <li>
          <strong>Restoration</strong> tries to rebuild things that are missing or damaged, such as
          clipped peaks, dropouts or lost high frequencies. Declipping research describes the task as
          <em> estimating</em> the original signal from damaged samples, using assumptions about how
          audio usually behaves. The result is a plausible reconstruction, not the original.
        </li>
      </ul>
      <p>
        ORYN Engine is an enhancement tool. Its chain includes simple click removal, but no declipping
        or other restoration. If your recording is badly damaged, use dedicated restoration software
        or re-record.
      </p>

      <H i={6} />
      <p>You can try the Voice Editor without an account:</p>
      <ol>
        <li>Open the <Link to="/voice-editor">AI Voice Editor</Link>.</li>
        <li>
          Upload an {listNames(VOICE_EDITOR.inputFormats)} file up to {VOICE_EDITOR.maxUploadMB} MB,
          or choose <strong>Record</strong> to record in your browser.
        </li>
        <li>
          Choose a processing mode. The public demo offers {listNames(demoModes)}; DeepFilter is in
          the registered workspace.
        </li>
        <li>Press <strong>Process Audio</strong> and wait for the result. Our short test clips took between 3 and 25 seconds.</li>
        <li>Play the original and the processed audio and compare them. Try the other mode if you are not happy with the result.</li>
        <li>
          To download the {VOICE_EDITOR.outputFormat} file, create a free account. The registered
          workspace also adds DeepFilter, the optional Final Polish step, and accepts recordings up
          to {formatSeconds(VOICE_EDITOR.maxDurationSecondsRegistered)}.
        </li>
      </ol>
      <figure className="not-prose my-6">
        <img
          src={S.screenshot.src}
          alt="Screenshot of the ORYN Voice Editor demo. On the left, an uploaded file named editor-noisy-source.wav, its waveform and the Basic and Advanced mode cards, with Advanced selected. On the right, the Output panel with a playable 4-second result, the labels Mode: Advanced and Format: WAV, and a Download Enhanced Audio button."
          width={S.screenshot.width}
          height={S.screenshot.height}
          loading="lazy"
          decoding="async"
          className="h-auto w-full rounded-xl border border-line"
        />
        <figcaption className="mt-2 text-[12.5px] text-fg-muted">
          Figure: the public Voice Editor demo after processing a test file in Advanced mode (screenshot taken {S.screenshot.capturedOn}).
        </figcaption>
      </figure>

      <H i={7} />
      <p>
        Here are real outputs from the live Voice Editor, with Final Polish off as in the public
        demo. Each test started from a clean ORYN text-to-speech clip, so no real person&apos;s voice
        is used. We then added one problem at a time with FFmpeg. Each test ran once; the times
        include upload, server queue and download.
      </p>
      <p>
        <strong>How to read the spectrograms:</strong> all of them use the same 0–12 kHz scale. The
        pure black gaps between words in every processed clip come from the{' '}
        <strong>silence-trimming</strong> step, which replaces pauses with digital silence. They are
        not a sign of noise reduction. To judge noise reduction, look at the background around and
        inside the words. We have not run a formal listening test, so listen and decide for yourself.
      </p>

      <AudioComparison
        title={`Test 1: ${S.noise.label}`}
        description={`${S.noise.made} The source is the same file used on the Voice Editor page (generated 18 December 2026).`}
        transcript={S.transcript}
        items={[
          { label: 'Original with noise', meta: `${S.noise.source.seconds} s`, src: S.noise.source.src, spectrogram: S.noise.source.spectrogram, spectrogramAlt: 'Spectrogram of the noisy test clip: an even layer of noise covers every frequency from 0 to 12 kHz, including the pauses between words, so the speech bands stand out less clearly.' },
          ...S.noise.outputs.map(o => ({
            label: `Processed with ${o.mode} mode`,
            meta: `${o.processSeconds} s to process${o.note ? ` (${o.note})` : ''}`,
            src: o.src,
            spectrogram: o.spectrogram,
            spectrogramAlt: {
              Basic: 'Spectrogram after Basic mode: pauses are black, and the speech bands are clearer than in the original, but a speckled noise texture is still visible across the upper frequencies inside and around words.',
              Advanced: 'Spectrogram after Advanced mode: very similar to Basic, with black pauses and some remaining speckled noise in the upper frequencies around words.',
              DeepFilter: 'Spectrogram after DeepFilter mode: pauses are black, and more of the area around and above the words is dark than in Basic or Advanced, while the voice harmonics remain visible.',
            }[o.mode],
          })),
        ]}
        footnote="What the spectrograms show: Basic and Advanced lower the noise but leave a visible speckled texture in the upper frequencies. DeepFilter leaves more of that area dark. Synthetic pink noise is easier to remove than real-world noise, so expect your own results to differ."
      />

      <AudioComparison
        title={`Test 2: ${S.echo.label}`}
        description={S.echo.made}
        transcript={S.transcript}
        items={[
          { label: 'Original with echo', meta: `${S.echo.source.seconds} s`, src: S.echo.source.src, spectrogram: S.echo.source.spectrogram, spectrogramAlt: 'Spectrogram of the echo test clip: each word is smeared into the next, the pauses are filled with fading reflections, and the sound continues after the last word.' },
          ...S.echo.outputs.map(o => ({
            label: `Processed with ${o.mode} mode`,
            meta: `${o.seconds} s long, ${o.processSeconds} s to process`,
            src: o.src,
            spectrogram: o.spectrogram,
            spectrogramAlt: o.spectrogram ? 'Spectrogram after DeepFilter mode: the pauses are now black and shorter, but the smearing inside each word, from the reflections, is still visible.' : undefined,
          })),
        ]}
        footnote="What the spectrograms show: the pauses are cleaned up, mostly by silence trimming, but the reflections inside each word remain. ORYN's echo reduction step is deliberately light, so strong room echo is best fixed when recording."
      />

      <AudioComparison
        title={`Test 3: ${S.clipped.label}`}
        description={S.clipped.made}
        transcript={S.transcript}
        items={[
          { label: 'Clean original (for reference)', meta: '5.2 s', src: S.clean.src, spectrogram: S.clean.spectrogram, spectrogramAlt: 'Spectrogram of the clean clip, for comparison: clear harmonic lines and darker upper frequencies.' },
          { label: 'Clipped version', meta: `${S.clipped.source.seconds} s`, src: S.clipped.source.src, spectrogram: S.clipped.source.spectrogram, spectrogramAlt: 'Spectrogram of the clipped clip: the words are brighter across the whole frequency range than in the clean clip, because clipping adds distortion at high frequencies.' },
          ...S.clipped.outputs.map(o => ({
            label: `Processed with ${o.mode} mode`,
            meta: `${o.seconds} s long, ${o.processSeconds} s to process`,
            src: o.src,
            spectrogram: o.spectrogram,
            spectrogramAlt: o.spectrogram ? 'Spectrogram after DeepFilter mode: pauses are black, but the words still show the dense, bright high-frequency energy caused by clipping.' : undefined,
          })),
        ]}
        footnote="What the spectrograms show: the distortion inside the words is still there after processing. No mode restores the clipped peaks, which is why avoiding clipping while recording matters so much."
      />

      <H i={8} />
      <p>
        The Voice Editor has three noise-removal modes. These descriptions come from the backend
        source code. The hosted service is deployed separately, but the output format and the
        shortened durations we measured match this code.
      </p>
      <div className="not-prose my-6 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full text-left text-[13.5px] text-fg-muted">
          <thead className="bg-card text-fg">
            <tr><th scope="col" className="p-3 font-semibold">Mode</th><th scope="col" className="p-3 font-semibold">How it works</th><th scope="col" className="p-3 font-semibold">Best for</th><th scope="col" className="p-3 font-semibold">Where</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr>
              <td className="p-3 font-medium text-fg">Basic</td>
              <td className="p-3">4th-order Butterworth high-pass filter at 80 Hz, then non-stationary spectral gating (noisereduce) set to remove 90% of the estimated noise.</td>
              <td className="p-3">Light, steady background noise</td>
              <td className="p-3">{modeByName('Basic')?.demo ? 'Demo and workspace' : 'Workspace'}</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-fg">Advanced</td>
              <td className="p-3">The same high-pass filter, notch filters at 50 Hz and 60 Hz for mains hum, then stronger spectral gating (95%).</td>
              <td className="p-3">Moderate noise, electrical hum</td>
              <td className="p-3">{modeByName('Advanced')?.demo ? 'Demo and workspace' : 'Workspace'}</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-fg">DeepFilter</td>
              <td className="p-3">The open-source DeepFilterNet3 neural model.</td>
              <td className="p-3">Noise that changes over time</td>
              <td className="p-3">{modeByName('DeepFilter')?.demo ? 'Demo and workspace' : 'Registered workspace'}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Basic and Advanced also trim silence from the ends and normalise the peak level before the
        rest of the chain. Whichever mode you pick, the file then goes through the same steps:
      </p>
      <ProcessingChainDiagram />

      <H i={9} />
      <p>
        Most enhancement problems are cheaper to prevent than to fix. These habits help with any
        tool:
      </p>
      <ul>
        <li><strong>Get close to the microphone.</strong> About a hand&apos;s width away gives more voice and less room.</li>
        <li><strong>Choose a soft room.</strong> Curtains, carpets, a sofa or a wardrobe full of clothes absorb echo. Avoid bare walls and kitchens.</li>
        <li><strong>Turn off what you can.</strong> Fans, air conditioning and notification sounds are easier to switch off than to remove.</li>
        <li><strong>Set the input level so loud words never clip.</strong> Record a loud test sentence first. If the meter hits the top, turn the gain down.</li>
        <li><strong>Keep a steady distance.</strong> Moving towards and away from the microphone changes the tone and volume.</li>
        <li><strong>Use a pop filter</strong>, or angle the microphone slightly, to avoid bursts on &ldquo;p&rdquo; and &ldquo;b&rdquo; sounds.</li>
        <li><strong>Process once and keep the original.</strong> Running a file through enhancement repeatedly adds artefacts.</li>
      </ul>
      <p>
        For a full recording-to-publishing workflow, see{' '}
        <Link to="/blog/start-podcast-with-ai-tools">How to Start a Podcast Using AI Tools</Link>. For
        a closer look at the editor&apos;s workflows, read the{' '}
        <Link to="/blog/ai-voice-editor-guide">AI Voice Editor guide</Link>.
      </p>

      <H i={10} />
      <p>Enhancement may not work, or may make things worse, when:</p>
      <ul>
        <li><strong>The recording is clipped</strong>: the distortion stays, as Test 3 shows.</li>
        <li><strong>Noise is as loud as the voice</strong>: there is too little speech to separate from the noise.</li>
        <li><strong>Several people talk at once, or music plays underneath</strong>: noise reduction is not source separation.</li>
        <li><strong>The room is very echoey</strong>: light echo reduction cannot undo strong reverb, as Test 2 shows.</li>
        <li><strong>Loud, sudden sounds overlap words</strong>: removing them would also remove part of the speech.</li>
        <li><strong>Strong settings are used on clean audio</strong>: speech can start to sound thin or artificial.</li>
      </ul>
      <p>ORYN Engine has some specific limits as well:</p>
      <ul>
        <li>Pauses are always shortened, so processed audio will not line up with the original video timeline.</li>
        <li>The public demo is preview-only, {GUEST_DAILY_LIMITS.editor} files a day per browser, and offers {listNames(demoModes)} only.</li>
        <li>Output is always mono {VOICE_EDITOR.outputFormat}, even if you upload stereo.</li>
      </ul>
      <p>
        Clean audio also helps later steps. If you plan to add subtitles, see{' '}
        <Link to="/blog/ai-captions-video">How to Add AI Captions to Any Video</Link>.
      </p>

      <H i={11} />
      {FAQS.map(f => (
        <div key={f.q}>
          <h3>{f.q}</h3>
          <p>{f.a}</p>
        </div>
      ))}

      <p>
        <strong>Try it on your own recording:</strong> open the{' '}
        <Link to="/voice-editor">ORYN AI Voice Editor</Link>, upload a short clip and compare
        Basic and Advanced side by side.
      </p>
    </BlogPost>
  );
}
