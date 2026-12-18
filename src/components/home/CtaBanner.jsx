import { useNavigate } from 'react-router-dom';
import { Globe2, Gauge, ShieldCheck, ArrowRight } from 'lucide-react';
import earth from '../../assets/images/earth.webp';

const pills = [
  {
    icon: Globe2,
    title: 'Browser-Based',
    text: 'Access our browser-based AI voice tools.',
  },
  {
    icon: Gauge,
    title: 'Processing Time',
    text: 'Processing time depends on your input and current server availability.',
  },
  {
    icon: ShieldCheck,
    title: 'Your Account',
    text: 'Signed-in projects are saved to your own project history.',
  },
];

export default function CtaBanner() {
  const navigate = useNavigate();


  return (
    <section className="relative px-4 sm:px-8 lg:px-14">
      <div className="mx-auto max-w-7xl">
        <div
          className="
            relative isolate overflow-hidden
            rounded-[28px] bg-ink-950
            px-6 py-10 sm:px-10 sm:py-14 lg:px-14
            lg:min-h-[380px] lg:flex lg:items-center
          "
        >
          {/* ---------- FULL-BLEED EARTH ---------- */}
          <img
            src={earth}
            alt=""
            aria-hidden="true"
            width={2172}
            height={724}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-center sm:object-right"
          />

          {/* Scrim: keeps the headline readable over the image.
              Opaque on the left, clear on the right where the globe sits. */}
          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute inset-0 -z-10
              bg-gradient-to-b from-ink-950/90 via-ink-950/70 to-ink-950/50
              sm:bg-gradient-to-r sm:from-ink-950 sm:via-ink-950/85 sm:to-transparent
            "
          />

          {/* Vertical softening so the globe never fights the pills */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/60 to-transparent"
          />

          <div className="relative w-full grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
            {/* ---------- LEFT: copy + actions ---------- */}
            <div>
              <h2 className="text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-fg-invert sm:text-4xl lg:text-5xl">
                Create Narration and Captions.
                <br />
                In Your Browser.
              </h2>

              <p className="mt-5 max-w-[46ch] text-[15px] leading-7 text-fg-invert-muted sm:text-base">
                Try the public demonstrations, then create a free account to
                download results and keep a project history.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <span className="inline-flex">
                  <button
                    onClick={() => navigate('/register')}
                    className="
                      group inline-flex min-h-[48px] w-full cursor-pointer items-center
                      justify-center gap-2 rounded-full
                      bg-brand-500 px-7 text-sm font-medium text-white
                      shadow-[0_8px_24px_-6px_rgba(102,154,247,0.55)]
                      transition duration-200
                      hover:bg-brand-600
                      hover:shadow-[0_14px_38px_-6px_rgba(102,154,247,0.75)]
                      focus-visible:outline-2 focus-visible:outline-offset-2
                      focus-visible:outline-brand-500
                    "
                  >
                    Get Started Free
                    <ArrowRight
                      size={16}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </button>
                </span>

                <button
                  onClick={() => {
                    document
                      .getElementById('features')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="
                    inline-flex min-h-[48px] cursor-pointer items-center
                    justify-center rounded-full
                    border border-line-invert bg-white/[0.04] px-7
                    text-sm font-medium text-fg-invert
                    transition duration-200
                    hover:bg-white/[0.09]
                    focus-visible:outline-2 focus-visible:outline-offset-2
                    focus-visible:outline-brand-500
                  "
                >
                  Explore Features
                </button>
              </div>
            </div>

            {/* ---------- RIGHT: feature pills ---------- */}
            <div className="flex justify-center lg:justify-end">
              <ul className="grid w-full gap-3 sm:grid-cols-3 lg:w-[248px] lg:shrink-0 lg:grid-cols-1">
                {pills.map(({ icon: Icon, title, text }) => (
                  <li
                    key={title}
                    className="
                      flex items-center gap-3 rounded-2xl
                      border border-white/12 bg-ink-950/80 px-4 py-3
                    "
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-500">
                      <Icon size={17} strokeWidth={1.8} />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-fg-invert">
                        {title}
                      </span>
                      <span className="block text-[11px] leading-snug text-fg-invert-muted">
                        {text}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
