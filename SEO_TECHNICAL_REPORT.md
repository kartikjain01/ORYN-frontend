# Technical SEO pass — final report (19 December 2026)

Baseline (Google Search Console, 19 Nov – 16 Dec 2026): 18 clicks, 2,190 impressions, CTR 0.82%, average position 20.15.
Nothing in this report has been committed or deployed. Search results can only be judged after deployment and re-crawling; no ranking or traffic change is claimed.

## 1–2. Issues found and severity

| # | Issue | Severity |
|---|---|---|
| 1 | Unknown URLs returned **200** with the homepage HTML (soft 404s), because a catch-all rewrite sent every path to `index.html` | High |
| 2 | Trailing-slash duplicates (`/about/` returned 200 alongside `/about`) | High |
| 3 | App/auth routes (`/dashboard`, `/settings`, `/register`…) were served the prerendered homepage, including its canonical tag | High |
| 4 | A sitewide `WebApplication` JSON-LD block in `index.html` was repeated on every page, alongside page-level schema | Medium |
| 5 | Prerendered pages could keep the shell's generic title and `<noscript>` fallback text, producing duplicate titles and generic headings in the raw HTML | Medium |
| 6 | Landing pages had extra `<h2>` headings ("Configure X", "Output") on demo panel labels, diluting the heading outline | Low |
| 7 | Titles/descriptions: some too long or generic (blog index, text to speech, voice editor, homepage) | Medium |
| 8 | No Organization/WebSite/Breadcrumb/Article graph; Article lacked author, publisher and dates | Medium |
| 9 | Weak internal linking from tool pages to their guides, and from guides back to tools and related guides | Medium |
| 10 | Product inconsistency: voice-clone reference length quoted as 30–60 s in the guide vs 15–30 s on the tool page; About page dropped the language count ("offers  output languages") | Medium |
| 11 | Accessibility: no skip link / no `#main` target; legal and 404 pages had no `<main>` landmark; a "Learn more" link with non-descriptive text (Lighthouse SEO 92) | Medium |
| 12 | Performance: the prerender script turned the Google Fonts preload into a render-blocking stylesheet; unused Orbitron font loaded on every page; caption display fonts loaded globally; AppLayout bundled into the main chunk | Medium |
| 13 | Live: apex → www redirect is **307** (temporary) | Low (Vercel domain setting, owner action) |
| 14 | `/blog/ai-audio-enhancement-guide`: 682 impressions, CTR 0.15% — thin content, title not matching queries | Medium (handled in the article rewrite) |

## 3. Changes made

**Routing and status codes** (`vercel.json`, `scripts/prerender.mjs`)
- `trailingSlash: false` (308 redirect to the slashless URL).
- Catch-all rewrite removed. App and auth routes rewrite explicitly to `app.html` — a clean shell with `noindex` — and also send an `X-Robots-Tag: noindex` header.
- Unmatched URLs now get a prerendered `404.html` with status 404 and `noindex`.
- Prerender keeps a single title per page, marks managed head tags so the client replaces rather than duplicates them, strips the `<noscript data-fallback>` block only from prerendered pages (it stays in the shell for no-JS visitors), and restores the non-blocking font preload.

**Head tags and structured data** (`src/components/SEO.jsx`, `src/lib/structuredData.js`)
- One SEO component for every public page: title or exact `fullTitle`, description, canonical, robots, Open Graph (site name, image size and alt text), Twitter and `article:*` tags.
- A single JSON-LD `@graph` per page:
  - Homepage: Organization and WebSite.
  - Tool pages: SoftwareApplication (price 0 only while no paid plan exists), FAQPage and BreadcrumbList.
  - Blog posts: Article (author, publisher, dates, image, section) and BreadcrumbList.
  - Blog index: Blog. About page: AboutPage.
- No ratings, reviews or invented figures. Organization has no logo, because no logo of at least 112 px exists.
- New titles and descriptions for the homepage, blog index, About page, text to speech, voice editor and the audio enhancement article.

**Content and links**
- `src/data/blogPosts.js`: central post list and tool↔guide mapping. Each tool page lists its guides; each article ends with a tool card and three related guides.
- Demo panel labels changed from `<h2>` to `<p>`, with the same styling.
- Voice-clone reference length unified from `productSpecs.js` (15–30 s recommended).
- `/blog/ai-audio-enhancement-guide` rewritten: 12 sections, a table of contents, three real before-and-after tests with spectrograms, a real screenshot, a description of each mode checked against the backend, an FAQ and ten verified sources.

**Accessibility and performance**
- Skip link, `id="main"` on 21 pages, and `<main>` on the legal and 404 pages.
- Descriptive cookie-banner link text.
- Google Fonts reduced to Inter. Caption fonts load only on the caption page.
- An `Inter Fallback` metric-matched font to reduce layout shift during the font swap.
- AppLayout lazy-loaded.

## 4. Modified files

Modified: `index.html`, `vercel.json`, `public/sitemap.xml`, `scripts/prerender.mjs`, `ADSENSE_REMEDIATION_REPORT.md`, `src/App.jsx`, `src/main.jsx`, `src/index.css`, `src/config/productSpecs.js`, `src/components/{SEO,AdUnit,CookieConsent}.jsx`, `src/components/home/ProductVisuals.jsx`, `src/pages/{Home,About,Analytics,CaptionGeneration,Dashboard,MyVoices,NotFound,Notifications,Projects,Settings,TextToSpeech,Upgrade,VoiceCloning,VoiceEditor}Page.jsx`, `src/pages/{CookiePolicy,PrivacyPolicy,TermsOfUse}.jsx`, `src/pages/landing/{LandingLayout,TextToSpeechLanding,VoiceCloningLanding,VoiceEditorLanding,CaptionGenerationLanding}.jsx`, `src/pages/blog/` (all 10 articles, `BlogIndex.jsx`, `BlogPost.jsx`).

New: `src/lib/{structuredData,adsense}.js`, `src/data/{blogPosts,blogEditorial}.js`, `src/components/{SkipLink,CaptionDemonstration}.jsx`, `src/components/blog/{AudioComparison,ProcessingChainDiagram,TableOfContents}.jsx`, `public/blog/audio-enhancement/` (10 images), `public/samples/` (10 audio/video files), this report.

(Some changes in these files come from the earlier AdSense readiness pass, which was also uncommitted.)

## 5. Before / after

**Status codes** (local server replicating `vercel.json`; production values are from before the change)

| URL | Production now | After |
|---|---|---|
| `/does-not-exist` | 200 (homepage HTML) | 404, noindex |
| `/about/` | 200 | 308 → `/about` |
| `/dashboard` | 200, homepage canonical | 200 app shell, noindex, no canonical |
| `http://` → `https://` | 308 | unchanged |
| apex → `www` | 307 | unchanged (owner action) |

**Lighthouse** (local production build served with gzip, simulated throttling, median of 3 runs; files in `/tmp/oryn-cap/lh`)

| Page | Device | Perf | A11y | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 73 → 69 | 100 → 100 | 92 → 100 | 2.94 → 2.86 s | 5.34 → 5.40 s | 195 → 252 ms | 0.000 → 0.003 |
| `/` | desktop | 98 → 98 | 100 → 100 | 92 → 100 | 0.74 → 0.60 s | 1.05 → 1.06 s | 22 → 41 ms | 0.000 → 0.009 |
| `/voice-clone` | mobile | 92 → 95 | 91 → 93 | 92 → 100 | 1.52 → 0.92 s | 3.24 → 2.89 s | 0 → 42 ms | 0.000 → 0.003 |
| `/voice-clone` | desktop | 99 → 100 | 91 → 93 | 92 → 100 | 0.54 → 0.25 s | 0.84 → 0.70 s | 0 → 0 ms | 0.002 → 0.029 |
| `/blog/ai-captions-video` | mobile | 93 → 96 | 91 → 93 | 92 → 100 | 2.45 → 0.91 s | 2.64 → 2.79 s | 0 → 6 ms | 0.004 → 0.044 |
| `/blog/ai-captions-video` | desktop | 100 → 100 | 91 → 93 | 92 → 100 | 0.63 → 0.25 s | 0.64 → 0.63 s | 0 → 0 ms | 0.000 → 0.001 |

Best Practices: 100 everywhere, before and after.

Notes:
- **SEO 92 → 100 on every page.** First contentful paint improved by 0.4–1.5 s on the tool and blog pages.
- **Homepage mobile is not improved.** Performance went 73 → 69, within the run-to-run spread (67–78 before, 69–74 after). The homepage is limited by the 554 KB main JavaScript chunk.
- **CLS rose on the blog post (0.044) and on desktop `/voice-clone` (0.029)** because of the font swap. Both are still under the 0.1 "good" threshold. The `Inter Fallback` font was added after these runs and **has not been re-measured**.
- **Not re-measured:** the audio-enhancement article rewrite, also made after these runs.
- Live production, homepage mobile (single run): performance 69, FCP 3.51 s, LCP 4.13 s.
- Main JS 578.2 → 553.8 KB (gzip 167.9 → 162.8 KB); AppLayout is now a separate 20.3 KB chunk.

## 6. Remaining issues

1. **Apex → www uses 307:** set a permanent redirect in Vercel's domain settings (owner).
2. **Homepage mobile LCP of about 5.4 s (simulated):** the main bundle still includes Supabase and shared code. Splitting it needs a refactor of the auth context; not done.
3. **CSS bundle of 200 KB raw (27 KB gzip):** not audited for unused rules.
4. **Accessibility 93 on tool and blog pages:** pre-existing colour-contrast and links-in-text-block issues in the existing design. Not changed, to preserve the design.
5. **No Organization logo:** add a square logo of at least 112 px to enable it.
6. **`SOCIAL_PROFILES` is empty:** `sameAs` is omitted until real profile URLs exist.
7. **`/my-voices` is linked but not routed:** it now returns 404. Route it or remove the link.
8. **`/register` shell:** still briefly has two `<title>` tags until hydration. It is noindex, so the SEO impact is negligible.
9. **Caption generation backend is broken:** `VideoExporter.export() got an unexpected keyword argument 'timeline_path'` (Hugging Face Space). Frontend work can't fix this.
10. **Query-to-page data:** Search Console data per query and page was not available, so title tuning beyond the audio article is based on page content, not query data.
11. **Re-measure CLS and Lighthouse** after deployment, then request re-indexing of the changed pages in Search Console.

## 7. Test results (19 December 2026, final build)

- **Head tags** (21 routes, rendered in Chrome): every route has 1 `<title>` and 1 `<h1>`, the correct self-canonical and no horizontal overflow. The 10 articles show a byline and a Sources section. The unknown URL returns `noindex,nofollow` with no canonical. No console errors, apart from the intended 404 response.
- **Ads gating** (11 routes × 3 consent states):
  - With no consent or consent declined, the AdSense script never loads.
  - With consent accepted, it loads only on `/` (3 slots), `/blog` (2) and blog posts (2). It does not load on `/about`, tool pages, auth, app or 404 pages.
  - Accepting on the banner loads ads immediately and stores the consent.
- **Live demos** (local build against production backends):
  - Text to speech: pass, 14 s, WAV.
  - Voice clone: pass, 60 s, WAV.
  - Voice editor (Basic): pass, 7 s, WAV.
  - **Caption generation: fail** (backend error above; the frontend shows the error correctly).
- **Audio article:** all 44 links and 24 media files resolve, the 12 table-of-contents anchors resolve, all 10 external sources return 200, and there is no overflow at 390 px.
- **Lint:** 103 problems, down from 111 at HEAD, with no new findings in changed code. All are pre-existing (`react-hooks/*` 58, `no-unused-vars` 32, `no-empty` 9, others 4).
- There is no automated test suite in the repository.

## 8. Build status

`npm run build` passes: Vite build in 6.3 s, prerender 21/21 (20 routes plus `404.html`). The only warning is the existing chunk-size warning for the 554 KB main chunk.
