import { Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import AdUnit from '../../components/AdUnit';
import { POSTS } from '../../data/blogPosts';
import { editorialFor, formatDate } from '../../data/blogEditorial';



export default function BlogIndex() {
  return (
    <div className="min-h-screen bg-page text-fg">
      <SEO
        fullTitle="AI Voice, Text to Speech & Caption Guides | ORYN Engine Blog"
        description="Practical, fact-checked guides on AI voice cloning, text to speech, audio clean-up and video captions, with real ORYN Engine examples and cited sources."
        path="/blog"
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }]}
        schema={{ '@type': 'Blog', '@id': 'https://www.orynengine.com/blog#blog', name: 'ORYN Engine Blog', url: 'https://www.orynengine.com/blog', publisher: { '@id': 'https://www.orynengine.com/#organization' } }}
      />
      <Navbar />

      <main id="main" className="mx-auto max-w-4xl px-6 pt-32 pb-20">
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
                  {(() => { const e = editorialFor(post.slug); return e
                    ? <span>Updated <time dateTime={e.updated}>{formatDate(e.updated)}</time></span>
                    : <span>{post.date}</span>; })()}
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
