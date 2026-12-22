import { Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import AdUnit from '../../components/AdUnit';
import { EDITORIAL_TEAM, editorialFor, formatDate } from '../../data/blogEditorial';
import { toolForPost, relatedPosts } from '../../data/blogPosts';
import { BASE_URL, ORG_ID } from '../../lib/structuredData';

export default function BlogPost({ meta, children }) {
  const editorial = editorialFor(meta.slug);
  const published = editorial?.published || meta.dateISO;
  const updated = editorial?.updated || published;
  const sources = meta.sources || [];
  const url = `${BASE_URL}/blog/${meta.slug}`;
  const tool = toolForPost(meta.slug);
  const related = relatedPosts(meta.slug);
  const articleSchema = {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: meta.title,
    description: meta.description,
    image: `${BASE_URL}/og-image.jpg`,
    datePublished: published,
    dateModified: updated,
    inLanguage: 'en',
    articleSection: meta.category,
    author: { '@type': 'Organization', name: EDITORIAL_TEAM.name, url: `${BASE_URL}${EDITORIAL_TEAM.aboutPath}` },
    publisher: { '@type': 'Organization', '@id': ORG_ID, name: 'ORYN Engine', url: BASE_URL },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  };

  return (
    <div className="min-h-screen bg-page text-fg">
      <SEO
        title={meta.title}
        fullTitle={meta.seoTitle}
        description={meta.description}
        path={`/blog/${meta.slug}`}
        type="article"
        article={{ publishedTime: published, modifiedTime: updated, section: meta.category }}
        breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, { name: meta.title, path: `/blog/${meta.slug}` }]}
        schema={articleSchema}
      />
      <Navbar />

      <main id="main" className="mx-auto max-w-4xl px-6 pt-32 pb-20">
        <nav aria-label="Breadcrumb" className="flex items-center gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted hover:text-brand-600 transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Home
          </Link>
          <span className="text-fg-muted/40">/</span>
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted hover:text-brand-600 transition"
          >
            Blog
          </Link>
        </nav>

        <article className="mt-8">
          <div className="flex items-center gap-3 text-[12px] font-medium text-fg-muted">
            <span className="rounded-full bg-brand-100 px-3 py-0.5 text-brand-600">
              {meta.category}
            </span>
            <span>{meta.readTime}</span>
          </div>

          <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            {meta.title}
          </h1>

          <p className="mt-4 text-[13px] text-fg-muted">
            By <Link to={EDITORIAL_TEAM.aboutPath} className="font-medium text-fg hover:text-brand-600">{EDITORIAL_TEAM.name}</Link>
            {' · '}Published <time dateTime={published}>{formatDate(published)}</time>
            {updated !== published && <>{' · '}Last updated <time dateTime={updated}>{formatDate(updated)}</time></>}
          </p>

          <div className="mt-10 prose prose-slate max-w-none text-[15px] leading-[1.85] text-fg/85
            [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:text-fg
            [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:text-fg
            [&_p]:mb-5
            [&_ul]:mb-5 [&_ul]:pl-5 [&_ul]:list-disc [&_ul_li]:mb-2
            [&_ol]:mb-5 [&_ol]:pl-5 [&_ol]:list-decimal [&_ol_li]:mb-2
            [&_strong]:text-fg [&_strong]:font-semibold
            [&_a]:text-brand-600 [&_a]:underline hover:[&_a]:text-brand-500
          ">
            {children}

            {sources.length > 0 && (
              <>
                <h2>Sources</h2>
                <ol className="text-[14px]">
                  {sources.map(src => (
                    <li key={src.url}>
                      <a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a>
                      {src.publisher && <> — {src.publisher}</>}
                      {src.note && <span className="text-fg-muted">. {src.note}</span>}
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>

          {(tool || related.length > 0) && (
            <section aria-labelledby="related-heading" className="mt-10">
              <h2 id="related-heading" className="text-xl font-bold tracking-tight">Related</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {tool && (
                  <li>
                    <Link to={tool.path} className="block h-full rounded-2xl border border-line bg-card p-5 transition hover:border-brand-500/40">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">Tool</span>
                      <span className="mt-1 block text-[15px] font-semibold text-fg">{tool.name}</span>
                      <span className="mt-1 block text-[13px] text-fg-muted">{tool.desc}</span>
                    </Link>
                  </li>
                )}
                {related.map(p => (
                  <li key={p.slug}>
                    <Link to={`/blog/${p.slug}`} className="block h-full rounded-2xl border border-line bg-card p-5 transition hover:border-brand-500/40">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">Guide</span>
                      <span className="mt-1 block text-[15px] font-semibold text-fg">{p.title}</span>
                      <span className="mt-1 block text-[13px] text-fg-muted">{p.excerpt}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <aside aria-label="About this article" className="mt-10 rounded-2xl border border-line bg-card p-6 text-[13.5px] leading-[1.75] text-fg-muted">
            <h2 className="text-[15px] font-semibold text-fg">About this article</h2>
            <p className="mt-2">
              {EDITORIAL_TEAM.description} Learn more <Link to={EDITORIAL_TEAM.aboutPath} className="text-brand-600 underline">about ORYN Engine</Link>.
              To report an error, email <a href={`mailto:${EDITORIAL_TEAM.email}`} className="text-brand-600 underline">{EDITORIAL_TEAM.email}</a>.
            </p>
            <p className="mt-2">This article is general information, not legal or professional advice.</p>
            {editorial && (
              <>
                <h3 className="mt-4 text-[13.5px] font-semibold text-fg">Revision history</h3>
                <ul className="mt-1 space-y-1">
                  <li><time dateTime={editorial.published}>{formatDate(editorial.published)}</time>: First published.</li>
                  {editorial.revisions.map(r => (
                    <li key={r.date}><time dateTime={r.date}>{formatDate(r.date)}</time>: {r.summary}</li>
                  ))}
                </ul>
              </>
            )}
          </aside>

          <div className="mt-10">
            <AdUnit format="responsive" />
          </div>

          <div className="mt-12 rounded-2xl border border-line bg-card p-8 text-center">
            <h3 className="text-xl font-bold">Ready to try it yourself?</h3>
            <p className="mt-2 text-[15px] text-fg-muted">
              Start creating with ORYN Engine — free to get started.
            </p>
            <Link
              to="/register"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-600 px-7 py-3 text-[13px] font-semibold uppercase tracking-wider text-white transition hover:bg-brand-500"
            >
              Get Started Free
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
