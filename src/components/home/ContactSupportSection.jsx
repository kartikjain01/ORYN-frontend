import { useState } from "react";
import {
  MessageSquare,
  Send,
  Clock3,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import { SOCIAL_PROFILES, validProfileUrl } from "../../config/socialLinks";

/* Official brand marks, drawn inline so they render in brand colours. */
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="shrink-0">
    <path fill="#0A66C2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" className="shrink-0">
    <path fill="#FFFFFF" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="shrink-0">
    <defs>
      <radialGradient id="ig-brand-gradient" cx="30%" cy="107%" r="150%">
        <stop offset="0%" stopColor="#FDF497" />
        <stop offset="5%" stopColor="#FDF497" />
        <stop offset="45%" stopColor="#FD5949" />
        <stop offset="60%" stopColor="#D6249F" />
        <stop offset="90%" stopColor="#285AEB" />
      </radialGradient>
    </defs>
    <rect x="2" y="2" width="20" height="20" rx="5.5" fill="none" stroke="url(#ig-brand-gradient)" strokeWidth="2.2" />
    <circle cx="12" cy="12" r="4.6" fill="none" stroke="url(#ig-brand-gradient)" strokeWidth="2.2" />
    <circle cx="17.6" cy="6.4" r="1.4" fill="url(#ig-brand-gradient)" />
  </svg>
);

const SOCIAL_PLATFORMS = [
  { id: 'linkedin', label: 'LinkedIn', Icon: LinkedInIcon, hover: 'hover:border-[#0A66C2] focus-visible:border-[#0A66C2]' },
  { id: 'x', label: 'X', Icon: XIcon, hover: 'hover:border-white/70 focus-visible:border-white/70' },
  { id: 'instagram', label: 'Instagram', Icon: InstagramIcon, hover: 'hover:border-[#D6249F] focus-visible:border-[#D6249F]' },
];

/* Only platforms with a valid official profile URL are shown. */
const SOCIAL_LINKS = SOCIAL_PLATFORMS
  .map(p => ({ ...p, url: validProfileUrl(p.id, SOCIAL_PROFILES[p.id]) }))
  .filter(p => p.url);

export default function ContactSupportSection() {
  const [form, setForm] = useState({ full_name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState(null);

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) {
      setError('Please fill in subject and message.');
      return;
    }
    setError('');
    setSending(true);

    const { data: { session } } = await supabase.auth.getSession();

    const { error: dbError } = await supabase
      .from('contact_messages')
      .insert({
        full_name: form.full_name.trim() || 'Anonymous',
        email: form.email.trim() || null,
        subject: form.subject.trim(),
        message: form.message.trim(),
        user_id: session?.user?.id || null,
      });

    setSending(false);
    if (dbError) {
      setError('Failed to send. Please try again.');
      return;
    }
    setSent(true);
  };

  return (
    <section className="relative px-6 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-brand-500">
            Feedback & Suggestions
          </p>

          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Help us build something better.
          </h2>

          <p className="mt-4 text-sm leading-7 text-white/55 sm:text-base">
            Share your ideas, feature requests, or feedback. Every suggestion
            helps us improve ORYN Engine for creators like you.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.05fr_1.25fr] lg:gap-6">
          <div className="space-y-5">
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_10px_30px_rgba(0,0,0,0.2)] transition hover:bg-white/[0.06]">
              <h3 className="text-lg font-semibold text-white">Follow Us</h3>
              <p className="mt-2 text-sm leading-6 text-white/55">
                Stay updated with new features, tips, and announcements.
              </p>
              {SOCIAL_LINKS.length > 0 ? (
                <div className="mt-5 flex flex-wrap gap-3">
                  {SOCIAL_LINKS.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`ORYN Engine on ${link.label} (opens in a new tab)`}
                      className={`inline-flex h-11 shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap rounded-2xl border border-white/10 bg-white/5 px-4 text-white/80 transition-colors duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-none ${link.hover}`}
                    >
                      <link.Icon />
                      <span className="text-xs font-medium">{link.label}</span>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-[11px] text-white/30">Social links coming soon</p>
              )}
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:bg-white/[0.06]">
              <h3 className="text-lg font-semibold text-white">Changelog</h3>
              <p className="mt-2 text-sm leading-6 text-white/55">
                Latest updates and improvements.
              </p>
              <ul className="mt-4 space-y-3 text-sm text-white/55">
                <li className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-green-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-green-400">New</span>
                  <div>
                    <span>Caption generation tool</span>
                    <span className="ml-2 text-[10px] text-white/30">Sep 2026</span>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-green-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-green-400">New</span>
                  <div>
                    <span>Voice editor with noise removal</span>
                    <span className="ml-2 text-[10px] text-white/30">Aug 2026</span>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-400">Improved</span>
                  <div>
                    <span>Dashboard analytics &amp; notifications</span>
                    <span className="ml-2 text-[10px] text-white/30">Aug 2026</span>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-green-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-green-400">New</span>
                  <div>
                    <span>Suggestion box &amp; feedback system</span>
                    <span className="ml-2 text-[10px] text-white/30">Sep 2026</span>
                  </div>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:bg-white/[0.06]">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15">
                <MessageSquare size={22} className="text-brand-500" />
              </div>
              <h3 className="text-lg font-semibold text-white">Common Questions</h3>
              <div className="mt-4 space-y-2">
                {[
                  { q: 'What audio formats are supported?', a: 'We support MP3 and WAV for uploads. Generated and processed audio is delivered as WAV.' },
                  { q: 'How long does voice cloning take?', a: 'It depends on the script length, language and server load. In our own test, building a voice profile took about 5 seconds and generating one sentence about 46 seconds.' },
                  { q: 'Can I use generated audio commercially?', a: 'Under our Terms of Use you keep ownership of what you generate. You must have the rights to your source material, including permission from anyone whose voice you clone.' },
                  { q: 'How do I upgrade or change my plan?', a: 'Paid plans have not launched. ORYN Engine currently offers a free account; the public demos have daily limits.' },
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-2 py-2">
                      <span className="text-sm text-white/55">{item.q}</span>
                      <ChevronDown
                        size={14}
                        className={`shrink-0 text-white/30 transition-transform duration-200 ${openFaq === i ? 'rotate-180' : ''}`}
                      />
                    </div>
                    <div
                      className={`overflow-hidden transition-all duration-200 ${openFaq === i ? 'max-h-32 pb-2' : 'max-h-0'}`}
                    >
                      <p className="text-[13px] leading-relaxed text-white/35 pl-0">{item.a}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
            {sent ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/15">
                  <CheckCircle2 size={32} className="text-green-400" />
                </div>
                <h3 className="text-xl font-semibold text-white">Thanks for the feedback!</h3>
                <p className="mt-3 max-w-xs text-sm leading-6 text-white/55">
                  We appreciate your suggestion. It helps us make ORYN Engine better.
                </p>
                <button
                  onClick={() => { setSent(false); setForm({ full_name: '', email: '', subject: '', message: '' }); }}
                  className="mt-6 rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  {/* flex-wrap: on narrow screens the whole badge drops below
                      the heading instead of its text wrapping. */}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <h3 className="text-2xl font-semibold text-white">
                      Suggestion Box
                    </h3>

                    <span className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/50">
                      Anonymous OK
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-white/55">
                    Drop us a suggestion, idea, or anything you'd like to see
                    in ORYN Engine. No reply needed — we read everything.
                  </p>
                </div>

                <form className="space-y-5" onSubmit={handleSubmit}>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-white/80">
                        Full Name
                      </label>
                      <input
                        type="text"
                        name="full_name"
                        value={form.full_name}
                        onChange={handleChange}
                        placeholder="Enter your name"
                        className="w-full min-h-[46px] rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 sm:px-5 text-sm text-white outline-none placeholder:text-white/35 transition-colors focus:border-brand-500"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-white/80">
                        Email Address
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="Enter your email"
                        className="w-full min-h-[46px] rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 sm:px-5 text-sm text-white outline-none placeholder:text-white/35 transition-colors focus:border-brand-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-white/80">
                      Subject
                    </label>
                    <input
                      type="text"
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      placeholder="Feature request, bug, idea..."
                      className="w-full min-h-[46px] rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 transition-colors focus:border-brand-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-white/80">
                      Message
                    </label>
                    <textarea
                      rows={6}
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Tell us what you'd like to see..."
                      className="w-full resize-none min-h-[46px] rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 sm:px-5 text-sm text-white outline-none placeholder:text-white/35 transition-colors focus:border-brand-500"
                    />
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 sm:px-5 text-xs leading-6 text-white/40">
                    Your name and email are optional — feel free to submit
                    anonymously. We read every suggestion.
                  </div>

                  {error && (
                    <p className="text-sm text-red-400">{error}</p>
                  )}

                  <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-3 text-xs text-white/40">
                      <span className="inline-flex items-center gap-2">
                        <ShieldCheck size={14} />
                        Your data stays private
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <Clock3 size={14} />
                        Takes 30 seconds
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex w-full shrink-0 flex-nowrap items-center justify-center gap-2.5 whitespace-nowrap min-h-[48px] rounded-2xl bg-brand-500 px-7 py-3 text-sm font-medium text-white shadow-[0_8px_24px_-6px_rgba(102,154,247,0.55)] transition hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed sm:w-auto sm:min-w-[168px]"
                    >
                      {sending ? (
                        <>
                          <Loader2 size={16} className="shrink-0 animate-spin" />
                          <span className="whitespace-nowrap">Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send size={16} className="shrink-0" />
                          <span className="whitespace-nowrap">Send Message</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
