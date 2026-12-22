/* ============================================================
   BLOG EDITORIAL METADATA — authorship, publication and revision dates.

   Dates are taken from this repository's git history (the site deploys
   from git, so the first commit that added an article is the earliest
   date it can have been public). Earlier displayed dates could not be
   verified and were replaced on 2026-12-19.

   When you change an article, add a revision entry here with the date
   and a one-line, honest summary of what changed.
   ============================================================ */

export const EDITORIAL_TEAM = {
  name: 'ORYN Engine Editorial Team',
  description:
    'Written and reviewed by the ORYN Engine team, the people who build and test the tools described on this site. Statements about ORYN Engine are checked against the live product before each revision.',
  aboutPath: '/about',
  email: 'orynengine@gmail.com',
};

const TITLE_SHORTENED = { date: '2026-11-28', summary: 'Headline shortened.' };
const PRODUCT_DETAILS = { date: '2026-12-11', summary: 'Product details (voice counts and language support) updated.' };
const FACT_CHECK = { date: '2026-12-18', summary: 'Fact-checked against the live product: unsupported claims removed and figures aligned with verified specifications.' };

export const BLOG_EDITORIAL = {
  'ai-voice-cloning-guide': { published: '2026-10-22', revisions: [TITLE_SHORTENED, PRODUCT_DETAILS, FACT_CHECK, { date: '2026-12-19', summary: 'Free demo language list updated after Hindi cloning was tested; recommended sample length aligned with our tests (15–30 s); sources added.' }] },
  'text-to-speech-creators': { published: '2026-10-22', revisions: [TITLE_SHORTENED, PRODUCT_DETAILS, FACT_CHECK, { date: '2026-12-19', summary: 'Rewritten and expanded: how speech enhancement works, enhancement versus restoration, a description of each ORYN mode checked against the backend code, three new before-and-after tests (noise, echo, clipping) with spectrograms, recording practices, limitations, an FAQ and ten sources.' }] },
  'ai-captions-video': { published: '2026-10-22', revisions: [TITLE_SHORTENED, PRODUCT_DETAILS, FACT_CHECK, { date: '2026-12-19', summary: 'Real transcription and correction demonstration added; rendering failure documented; sources added.' }] },
  'ai-voice-editor-guide': { published: '2026-10-22', revisions: [TITLE_SHORTENED, PRODUCT_DETAILS, FACT_CHECK, { date: '2026-12-19', summary: 'Sources added.' }] },
  'how-ai-voice-cloning-works': { published: '2026-10-26', revisions: [TITLE_SHORTENED, FACT_CHECK, { date: '2026-12-19', summary: 'Sources added; sample-length, embedding-size and fine-tuning figures corrected to match the cited research.' }] },
  'best-free-tts-tools-2026': { published: '2026-10-26', revisions: [TITLE_SHORTENED, PRODUCT_DETAILS, FACT_CHECK, { date: '2026-12-19', summary: 'Competitor details reviewed against official pages; AWS free-tier, Coqui licence and maintenance, and Bark memory details corrected; sources added.' }] },
  'ai-audio-enhancement-guide': { published: '2026-10-26', revisions: [TITLE_SHORTENED, FACT_CHECK, { date: '2026-12-19', summary: 'Sources added.' }] },
  'start-podcast-with-ai-tools': { published: '2026-10-26', revisions: [PRODUCT_DETAILS, FACT_CHECK, { date: '2026-12-19', summary: 'Sources added; one overstated sentence softened.' }] },
  'voice-cloning-ethics-legal-guide': { published: '2026-10-26', revisions: [TITLE_SHORTENED, FACT_CHECK, { date: '2026-12-19', summary: 'Legal and platform-policy statements checked against primary sources and corrected (Puttaswamy, IT Act s.66D, FCC, FTC, Spotify, Meta, TikTok); sources added.' }] },
  'ai-tools-for-youtubers-2026': { published: '2026-10-26', revisions: [TITLE_SHORTENED, PRODUCT_DETAILS, FACT_CHECK, { date: '2026-12-19', summary: 'Sources added; two unsupported generalisations softened.' }] },
};

export const formatDate = iso =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function editorialFor(slug) {
  const e = BLOG_EDITORIAL[slug];
  if (!e) return null;
  const revisions = [...e.revisions].sort((a, b) => a.date.localeCompare(b.date));
  return { ...e, revisions, updated: revisions.length ? revisions[revisions.length - 1].date : e.published };
}
