import { Helmet } from 'react-helmet-async';
import { BASE_URL, breadcrumbList, graph } from '../lib/structuredData';

const SITE_NAME = 'ORYN Engine';
const DEFAULT_TITLE = 'ORYN Engine: AI Voice Cloning, Text to Speech & Captions';
const DEFAULT_DESCRIPTION = 'ORYN Engine is a browser-based AI workspace for voice cloning, text-to-speech generation, audio enhancement and video captioning.';
const DEFAULT_IMAGE = { url: `${BASE_URL}/og-image.jpg`, width: 1200, height: 630, alt: 'ORYN Engine: AI voice and caption tools in the browser' };

/* Single place for page metadata. Every public page should render this
   once.
   - title:      page title; " — ORYN Engine" is appended.
   - fullTitle:  exact <title> (no suffix), for pages with a tuned title.
   - schema:     a JSON-LD node or array of nodes (combined in one @graph).
   - breadcrumbs:[{ name, path }] → BreadcrumbList.
   - article:    { publishedTime, modifiedTime, section } for blog posts. */
export default function SEO({
  title,
  fullTitle: fullTitleProp,
  description = DEFAULT_DESCRIPTION,
  socialTitle,
  socialDescription,
  path = '/',
  image = DEFAULT_IMAGE,
  type = 'website',
  noindex = false,
  schema = null,
  breadcrumbs = null,
  article = null,
}) {
  const fullTitle = fullTitleProp || (title ? `${title} — ${SITE_NAME}` : DEFAULT_TITLE);
  const url = `${BASE_URL}${path}`;
  const img = typeof image === 'string' ? { url: image } : image;
  const ogTitle = socialTitle || fullTitle;
  const ogDescription = socialDescription || description;

  const nodes = [
    ...(Array.isArray(schema) ? schema : schema ? [schema] : []),
    ...(breadcrumbs?.length ? [breadcrumbList(breadcrumbs)] : []),
  ].map(n => {
    if (!n || !n['@context']) return n;
    const { '@context': _ctx, ...rest } = n; // nodes are re-wrapped in one @graph
    return rest;
  });

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex ? <meta name="robots" content="noindex,nofollow" /> : <link rel="canonical" href={url} />}

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={ogTitle} />
      <meta property="og:description" content={ogDescription} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={img.url} />
      {img.width && <meta property="og:image:width" content={String(img.width)} />}
      {img.height && <meta property="og:image:height" content={String(img.height)} />}
      {img.alt && <meta property="og:image:alt" content={img.alt} />}
      {article?.publishedTime && <meta property="article:published_time" content={article.publishedTime} />}
      {article?.modifiedTime && <meta property="article:modified_time" content={article.modifiedTime} />}
      {article?.section && <meta property="article:section" content={article.section} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={ogTitle} />
      <meta name="twitter:description" content={ogDescription} />
      <meta name="twitter:image" content={img.url} />
      {img.alt && <meta name="twitter:image:alt" content={img.alt} />}

      {nodes.length > 0 && (
        <script type="application/ld+json">{JSON.stringify(nodes.length === 1 ? { '@context': 'https://schema.org', ...nodes[0] } : graph(nodes))}</script>
      )}
    </Helmet>
  );
}

export { BASE_URL, SITE_NAME };
