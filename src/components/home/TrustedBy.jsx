import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ChevronDown } from 'lucide-react';

import {
  TTS, VOICE_CLONE, VOICE_EDITOR, EDITOR_MODES, CAPTIONS, CAPTION_STYLES, PLANS, GUEST_DAILY_LIMITS, AVAILABLE_TOOL_COUNT,
  listNames, captionStyleNames, cloneLanguageNames, formatSeconds,
} from '../../config/productSpecs';

/* Every value below comes from src/config/productSpecs.js. Do not add
   speed, accuracy or model claims here unless they have been verified. */
const faqs = [
  {
    q: 'What is ORYN Engine?',
    a: 'ORYN Engine is a browser-based AI workspace for voice cloning, text-to-speech generation, audio enhancement, video captioning and speech-to-text transcription. Public demonstrations let you try each tool before creating an account.',
  },
  {
    q: 'How does voice cloning work?',
    a: `You upload or record an authorized voice sample (${listNames(VOICE_CLONE.inputFormats)}, up to ${formatSeconds(VOICE_CLONE.maxReferenceSeconds)} and ${VOICE_CLONE.maxUploadMB} MB). ORYN builds a voice profile from it, then generates speech from your script. The public demo outputs ${listNames(cloneLanguageNames('demo'))}; the registered workspace offers ${VOICE_CLONE.languagesRegistered.length} output languages. Results are similar to the reference voice, not an exact copy.`,
  },
  {
    q: 'How does caption generation work?',
    a: `Upload a video (${listNames(CAPTIONS.inputFormats)}) and select a caption style. Speech is transcribed with ${CAPTIONS.transcriptionEngine}, an ASS subtitle file is generated from your chosen template, and the captions are burned into the video using FFmpeg.`,
  },
  {
    q: 'What caption styles are available?',
    a: `There are ${CAPTIONS.styleCount} styles: ${listNames(CAPTION_STYLES.map(s => `${s.name} (${s.desc.toLowerCase()})`))}. The free demo includes ${listNames(captionStyleNames(true))}.`,
  },
  {
    q: 'What languages does transcription support?',
    a: `${listNames(CAPTIONS.languages)}. Accuracy depends on audio clarity, background noise, accents and overlapping speech, so review captions before publishing. For videos that mix languages, select the language manually rather than relying on auto-detect.`,
  },
  {
    q: 'What is the Text to Speech feature?',
    a: `Type or paste a script and generate speech with ${TTS.voiceCount} AI voices (${TTS.englishVoiceCount} English, ${TTS.hindiVoiceCount} Hindi). The free demo offers ${TTS.demoVoiceCount} voices and lets you preview the result; sign up to download ${TTS.outputFormat} audio.`,
  },
  {
    q: 'What does the Voice Editor do?',
    a: `It reduces background noise and processes recorded speech. The demo offers ${listNames(EDITOR_MODES.filter(m => m.demo).map(m => m.name))} modes; the registered workspace adds ${listNames(EDITOR_MODES.filter(m => !m.demo).map(m => m.name))}. Upload ${listNames(VOICE_EDITOR.inputFormats)} files or record in the browser. Some defects, such as clipping or overlapping speakers, cannot be fully corrected.`,
  },
  {
    q: 'Is there a file size or duration limit?',
    a: `Captions: demo videos up to ${formatSeconds(CAPTIONS.demo.maxDurationSeconds)} and ${CAPTIONS.demo.maxUploadMB} MB; registered videos up to ${formatSeconds(CAPTIONS.registered.maxDurationSeconds)} and ${CAPTIONS.registered.maxUploadMB} MB. Voice cloning: reference audio up to ${formatSeconds(VOICE_CLONE.maxReferenceSeconds)} and ${VOICE_CLONE.maxUploadMB} MB. Voice Editor: up to ${VOICE_EDITOR.maxUploadMB} MB (${formatSeconds(VOICE_EDITOR.maxDurationSecondsRegistered)} in the workspace). Text to speech: ${TTS.maxCharsDemo} characters in the demo, ${TTS.maxCharsRegistered.toLocaleString()} when signed in.`,
  },
  {
    q: 'Are there usage limits on the free demo?',
    a: `Yes. Without an account, each browser can run ${GUEST_DAILY_LIMITS.tts} text-to-speech, ${GUEST_DAILY_LIMITS.clone} voice cloning, ${GUEST_DAILY_LIMITS.editor} voice editor and ${GUEST_DAILY_LIMITS.caption} caption generations per day.`,
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. ORYN Engine runs in your web browser. Microphone recording requires browser permission.',
  },
  {
    q: 'Can I use a cloned voice in my videos?',
    a: 'Only if the voice is your own or you have the speaker\'s explicit permission. Do not use generated voices for impersonation, fraud, harassment or misleading content, and review each clip before publishing. See our Terms of Use.',
  },
  {
    q: 'Can I export captions separately?',
    a: 'The free demo lets you preview your captioned video. Registered users can download the MP4 with burned-in captions or an ASS subtitle file for use in other video editors.',
  },
  {
    q: 'Is ORYN Engine free to use?',
    a: `${PLANS.summary} The free account includes all ${AVAILABLE_TOOL_COUNT} available tools.`,
  },
  {
    q: 'How long does processing take?',
    a: 'Processing time depends on input length, the selected model or mode, and current server availability. The servers can take longer to respond when they have been idle.',
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export default function TrustedBy() {
  const [open, setOpen] = useState(null);

  return (
    <section className="relative px-4 pt-16 pb-8 sm:px-8 lg:px-14">
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>
      <div className="mx-auto max-w-6xl">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.15em] text-brand-600">
          FAQ
        </p>
        <h2 className="mt-3 text-center text-[28px] font-bold tracking-[-0.02em] text-fg sm:text-[34px]">
          Frequently Asked Questions
        </h2>
        <p className="mt-3 text-center text-[15px] text-fg-muted">
          Answers about ORYN Engine's tools, limits and responsible use.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-x-30 gap-y-0 lg:grid-cols-2">
          {faqs.map((faq, i) => {
            const isOpen = open === i;
            return (
              <div key={i} className="border-b border-slate-200/80">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-brand-600"
                >
                  <span className="text-[15px] font-semibold text-fg">
                    {faq.q}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-fg-muted transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    isOpen ? 'max-h-48 pb-5' : 'max-h-0'
                  }`}
                >
                  <p className="text-[14px] leading-[1.7] text-fg-muted">
                    {faq.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
