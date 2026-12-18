import { Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import AdUnit from '../../components/AdUnit';
import { CAPTIONS } from '../../config/productSpecs';

const POSTS = [
  {
    slug: 'ai-voice-cloning-guide',
    title: 'AI Voice Cloning: Creator\'s Guide (2026)',
    excerpt: 'How AI voice cloning works, where it is useful, what its limits are, and how to clone your own voice responsibly with ORYN Engine.',
    date: '2026-10-15',
    readTime: '7 min read',
    category: 'Voice Cloning',
  },
  {
    slug: 'text-to-speech-creators',
    title: 'Text-to-Speech for Creators: Voiceover Guide',
    excerpt: 'How creators can use AI text-to-speech for videos, podcasts and courses — practical script tips, limitations, and real English and Hindi samples.',
    date: '2026-10-10',
    readTime: '6 min read',
    category: 'Text to Speech',
  },
  {
    slug: 'ai-captions-video',
    title: `How to Add AI Captions to Any Video (${CAPTIONS.styleCount} Styles)`,
    excerpt: 'A practical guide to automatic video captions: why captions help viewers, how AI transcription works, and how to review captions before publishing.',
    date: '2026-10-05',
    readTime: '5 min read',
    category: 'Captions',
  },
  {
    slug: 'ai-voice-editor-guide',
    title: 'AI Voice Editor: A Practical Guide to Cleaning Up Recordings',
    excerpt: 'How to trim recordings, reduce background noise and choose a processing mode in ORYN Engine — and what audio cleanup cannot fix.',
    date: '2026-10-01',
    readTime: '6 min read',
    category: 'Voice Editor',
  },
  {
    slug: 'how-ai-voice-cloning-works',
    title: 'How AI Voice Cloning Works: The Tech Explained',
    excerpt: 'An explainer on the mel spectrograms, speaker embeddings and synthesis models behind modern AI voice cloning systems.',
    date: '2026-09-25',
    readTime: '7 min read',
    category: 'Technology',
  },
  {
    slug: 'best-free-tts-tools-2026',
    title: 'Free Text-to-Speech Tools in 2026: An Overview',
    excerpt: 'An overview of selected free and open-source TTS tools based on their publicly documented features, workflows and usage options.',
    date: '2026-09-20',
    readTime: '7 min read',
    category: 'Text to Speech',
  },
  {
    slug: 'ai-audio-enhancement-guide',
    title: 'AI Audio Enhancement: How to Clean Up a Recording',
    excerpt: 'How audio enhancement reduces noise, hum and silence — with a real before-and-after test on the ORYN backend and an honest look at its limits.',
    date: '2026-09-15',
    readTime: '7 min read',
    category: 'Audio Enhancement',
  },
  {
    slug: 'start-podcast-with-ai-tools',
    title: 'How to Start a Podcast Using AI Tools in 2026',
    excerpt: 'A step-by-step guide to planning, producing and promoting a podcast with AI voice, audio cleanup and captioning tools — including their limits.',
    date: '2026-09-10',
    readTime: '7 min read',
    category: 'Guides',
  },
  {
    slug: 'voice-cloning-ethics-legal-guide',
    title: 'Voice Cloning Ethics: Consent and Legal Basics',
    excerpt: 'Understanding the ethical and legal landscape of AI voice cloning — consent requirements, fair use, and responsible creation.',
    date: '2026-09-05',
    readTime: '6 min read',
    category: 'Ethics',
  },
  {
    slug: 'ai-tools-for-youtubers-2026',
    title: 'AI Tools for YouTubers in 2026: A Practical Overview',
    excerpt: 'An overview of AI tools for voiceovers, captions, audio cleanup, thumbnails and SEO — and where human review is still needed.',
    date: '2026-08-28',
    readTime: '7 min read',
    category: 'YouTube',
  },
];

export default function BlogIndex() {
  return (
    <div className="min-h-screen bg-page text-fg">
      <SEO
        title="Blog"
        description="Tips, guides, and insights on AI voice cloning, text-to-speech, audio editing, and caption generation for creators."
        path="/blog"
      />
      <Navbar />

      <main className="mx-auto max-w-4xl px-6 pt-32 pb-20">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted hover:text-brand-600 transition mb-6"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to Home
        </Link>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Blog</h1>
        <p className="mt-3 text-fg-muted text-[15px] max-w-xl">
          Guides, tips, and insights on AI voice technology for creators and teams.
        </p>

        <div className="mt-12 flex flex-col gap-8">
          {POSTS.map((post, i) => (
            <article key={post.slug}>
              <Link
                to={`/blog/${post.slug}`}
                className="group block rounded-2xl border border-line bg-card p-6 sm:p-8 transition hover:border-brand-500/40 hover:shadow-lg"
              >
                <div className="flex items-center gap-3 text-[12px] font-medium text-fg-muted">
                  <span className="rounded-full bg-brand-100 px-3 py-0.5 text-brand-600">
                    {post.category}
                  </span>
                  <span>{post.date}</span>
                  <span>{post.readTime}</span>
                </div>
                <h2 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight group-hover:text-brand-600 transition-colors">
                  {post.title}
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">
                  {post.excerpt}
                </p>
              </Link>

              {i === 2 && (
                <div className="mt-8">
                  <AdUnit format="responsive" />
                </div>
              )}
            </article>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
