import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { Mic2, Waves, SlidersHorizontal, Captions } from 'lucide-react';
import { TTS, VOICE_CLONE, EDITOR_MODES, CAPTIONS, PLANS, AVAILABLE_TOOL_COUNT, listNames, cloneLanguageNames, cloneLanguageSummary } from '../config/productSpecs';

const TOOLS = [
  {
    icon: Mic2,
    name: 'Voice Cloning',
    desc: `Create a synthetic voice using an authorized voice recording. ${cloneLanguageSummary()}`,
  },
  {
    icon: Waves,
    name: 'Text to Speech',
    desc: `Convert written scripts into spoken audio with ${TTS.voiceCount} AI voices (${TTS.englishVoiceCount} English, ${TTS.hindiVoiceCount} Hindi).`,
  },
  {
    icon: SlidersHorizontal,
    name: 'Voice Editor',
    desc: `Reduce background noise in recorded speech with ${listNames(EDITOR_MODES.map(m => m.name))} modes, and compare the result with the original.`,
  },
  {
    icon: Captions,
    name: 'Caption Generation',
    desc: `Transcribe speech in short videos (${listNames(CAPTIONS.languages.slice(1))}) and apply one of ${CAPTIONS.styleCount} caption styles. Review the transcript before publishing.`,
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-page text-fg">
      <SEO
        title="About"
        description="About ORYN Engine: the team behind browser-based AI tools for voice cloning, text to speech, audio enhancement and captions, and how we build them responsibly."
        path="/about"
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }]}
        schema={{ '@type': 'AboutPage', name: 'About ORYN Engine', url: 'https://www.orynengine.com/about', about: { '@id': 'https://www.orynengine.com/#organization' } }}
      />
      <Navbar />

      <main id="main" className="mx-auto max-w-4xl px-6 pt-32 pb-20">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted hover:text-brand-600 transition mb-8"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to Home
        </Link>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">About ORYN Engine</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-fg-muted">
          ORYN Engine is an AI-powered audio and captioning platform designed to simplify common
          content creation workflows. The platform brings together voice generation, authorized
          voice cloning, audio enhancement and automatic video captioning within a browser-based
          workspace.
        </p>

        {/* MISSION */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Our Mission</h2>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            Our mission is to make audio production and captioning tools more accessible to
            independent creators, educators and small teams.
          </p>
        </section>

        {/* DEVELOPMENT APPROACH */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Development Approach</h2>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            ORYN Engine integrates speech synthesis, transcription and audio processing
            technologies into a unified interface. The platform is maintained and improved
            according to technical testing, feature requirements and user feedback.
          </p>
        </section>

        {/* CORE TOOLS */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Core Tools</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {TOOLS.map((tool) => (
              <div key={tool.name} className="rounded-2xl border border-line bg-card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100">
                  <tool.icon size={20} className="text-brand-600" />
                </div>
                <h3 className="text-base font-semibold">{tool.name}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-fg-muted">{tool.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">How It Works</h2>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            ORYN Engine runs in your web browser; the AI processing happens on our servers. Each
            tool has a public demonstration you can try without an account, with daily usage
            limits and preview-only results. A free account removes the demo cap, unlocks the full
            set of voices, styles and modes, and lets you download results.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-card p-5">
              <p className="text-2xl font-bold text-brand-600">1</p>
              <h3 className="mt-2 text-sm font-semibold">Try a Demo</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                Open any tool page and try the public demonstration before signing up.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <p className="text-2xl font-bold text-brand-600">2</p>
              <h3 className="mt-2 text-sm font-semibold">Create a Free Account</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                Sign up with email or Google. {PLANS.summary}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <p className="text-2xl font-bold text-brand-600">3</p>
              <h3 className="mt-2 text-sm font-semibold">Generate & Review</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                Generate audio or captions, preview the result, and review it before you publish.
              </p>
            </div>
          </div>
        </section>

        {/* TECHNOLOGY */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Our Technology</h2>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            ORYN Engine combines open-source speech and audio technologies with its own
            processing pipeline. Components we can name publicly:
          </p>
          <ul className="mt-5 space-y-3 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            <li className="flex gap-3">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
              <span><strong className="text-fg font-semibold">faster-whisper</strong>: speech recognition for caption generation, with word-level timings.</span>
            </li>
            <li className="flex gap-3">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
              <span><strong className="text-fg font-semibold">DeepFilterNet</strong>: neural noise suppression used by the Voice Editor&apos;s DeepFilter mode. The Basic and Advanced modes use filtering and spectral noise reduction.</span>
            </li>
            <li className="flex gap-3">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
              <span><strong className="text-fg font-semibold">FFmpeg</strong>: audio and video processing, including burning captions into exported videos.</span>
            </li>
            <li className="flex gap-3">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
              <span><strong className="text-fg font-semibold">Speech synthesis and voice cloning</strong>: open-source neural text-to-speech and voice cloning models hosted on our servers.</span>
            </li>
          </ul>
        </section>

        {/* CURRENT FEATURES */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">What Is Available Today</h2>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            {AVAILABLE_TOOL_COUNT} tools are available: Voice Cloning, Text to Speech, Voice Editor,
            Caption Generation and Speech to Text. A Storyboard tool and a Video Editor are planned but not available,
            and no release dates have been announced.
          </p>
        </section>

        {/* RESPONSIBLE AI */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Responsible AI Practices</h2>
          <ul className="mt-4 space-y-3 text-[15px] leading-[1.85] text-fg/85 max-w-2xl list-disc pl-5">
            <li>Voice cloning is intended only for your own voice or voices you have explicit permission to use. The public demo asks you to confirm this before an uploaded or recorded sample is processed, and its built-in sample voices are synthetic.</li>
            <li>Generated voices must not be used for impersonation, fraud, harassment or misleading representations. See our <Link to="/terms" className="text-brand-600 hover:underline">Terms of Use</Link>.</li>
            <li>We describe output quality as it is: results can differ from the reference voice, transcripts can contain errors, and noise reduction cannot fix every recording. Review outputs before publishing.</li>
            <li>We do not publish accuracy or speed statistics we have not measured.</li>
          </ul>
        </section>

        {/* USE CASES */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Who ORYN Engine Is For</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-card p-5">
              <h3 className="text-sm font-semibold">Video Creators</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                Draft voiceovers, clean up recorded narration, and add captions to short videos.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <h3 className="text-sm font-semibold">Podcasters</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                Reduce background noise in recordings and generate short intro or outro narration.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <h3 className="text-sm font-semibold">Educators</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                Generate English or Hindi narration for lessons and caption short lecture clips.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-5">
              <h3 className="text-sm font-semibold">Small Teams</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
                Keep voice, audio clean-up and captioning in one browser-based workspace.
              </p>
            </div>
          </div>
        </section>

        {/* WHO WE ARE */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Who We Are</h2>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            We&apos;re a small team of developers and creators based in Jaipur, India. ORYN Engine
            started as a side project: we wanted a simple, free platform to generate voiceovers
            and clone our own voices without the cost and complexity of existing tools.
          </p>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            Text to Speech, Voice Cloning, Voice Editor and Caption Generation are now available
            in one workspace. We pitched ORYN Engine at Rajasthan AI Builders (RAIB) in July 2026,
            and we continue to improve the platform based on testing and user feedback.
          </p>
        </section>

        {/* CONTACT */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Contact and Support</h2>
          <p className="mt-4 text-[15px] leading-[1.85] text-fg/85 max-w-2xl">
            Email <a href="mailto:orynengine@gmail.com" className="text-brand-600 hover:underline">orynengine@gmail.com</a> for
            support, privacy requests or to report misuse of a cloned voice. Signed-in users can also
            send feedback from each tool.
          </p>
        </section>

        {/* FAQ */}
        <section className="mt-14">
          <h2 className="text-xl font-bold tracking-tight">Frequently Asked Questions</h2>
          <div className="mt-6 space-y-5 max-w-2xl">
            <div>
              <h3 className="text-[15px] font-semibold">Is ORYN Engine really free?</h3>
              <p className="mt-2 text-[14px] leading-[1.85] text-fg-muted">
                Yes. {PLANS.summary} All {AVAILABLE_TOOL_COUNT} available tools can be used with a free account.
                The public demonstrations have daily limits.
              </p>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold">Do I need to install anything?</h3>
              <p className="mt-2 text-[14px] leading-[1.85] text-fg-muted">
                No. ORYN Engine runs in your browser, and the AI processing happens on our
                servers. Recording from a microphone requires browser permission.
              </p>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold">What languages are supported?</h3>
              <p className="mt-2 text-[14px] leading-[1.85] text-fg-muted">
                Text to Speech supports English and Hindi with {TTS.voiceCount} voices. Caption
                generation supports {listNames(CAPTIONS.languages.slice(1))}, with optional
                auto-detection. Voice cloning generates {listNames(cloneLanguageNames('demo'))} speech in the free demo and offers{' '}
                {VOICE_CLONE.languagesRegistered.length} output languages in the registered workspace.
              </p>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold">How does voice cloning work? Is it safe?</h3>
              <p className="mt-2 text-[14px] leading-[1.85] text-fg-muted">
                Voice cloning builds a voice profile from a reference recording of up to 2 minutes
                and generates speech with similar characteristics. The result is not an exact copy.
                Only clone your own voice or a voice you have explicit permission to use; the public
                demo asks you to confirm this before processing an uploaded or recorded sample.
              </p>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold">What audio formats can I export?</h3>
              <p className="mt-2 text-[14px] leading-[1.85] text-fg-muted">
                Generated and processed audio is delivered as WAV. Captioned videos are exported as
                MP4 files with captions burned in, or as an ASS subtitle file.
              </p>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold">Can I use ORYN Engine for commercial projects?</h3>
              <p className="mt-2 text-[14px] leading-[1.85] text-fg-muted">
                Under our Terms of Use you retain ownership of the content you upload and generate.
                You are responsible for having the rights to your source material, including
                permission from anyone whose voice you clone.
              </p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mt-16 rounded-2xl border border-line bg-card p-8 text-center">
          <h3 className="text-xl font-bold">Ready to create?</h3>
          <p className="mt-2 text-[15px] text-fg-muted">
            Try a public demonstration, or create a free account.
          </p>
          <Link
            to="/register"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-600 px-7 py-3 text-[13px] font-semibold uppercase tracking-wider text-white transition hover:bg-brand-500"
          >
            Get Started Free
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
