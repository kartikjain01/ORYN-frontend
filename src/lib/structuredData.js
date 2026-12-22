/* ============================================================
   STRUCTURED DATA (schema.org JSON-LD) helpers.

   Only facts that are true today are emitted: no ratings, reviews,
   user counts or invented prices. "price: 0" reflects the free account
   and the free public demos (see PLANS in config/productSpecs.js).
   Organization "logo" is omitted until a square logo of at least
   112x112 px exists (Google requirement); the favicon is 64x64.
   ============================================================ */
import { PLANS } from '../config/productSpecs';
import { SOCIAL_PROFILES, validProfileUrl } from '../config/socialLinks';

export const BASE_URL = 'https://www.orynengine.com';
export const ORG_ID = `${BASE_URL}/#organization`;
export const WEBSITE_ID = `${BASE_URL}/#website`;

const sameAs = () =>
  Object.entries(SOCIAL_PROFILES)
    .map(([platform, url]) => validProfileUrl(platform, url))
    .filter(Boolean);

export const organization = () => {
  const links = sameAs();
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: 'ORYN Engine',
    url: BASE_URL,
    email: 'orynengine@gmail.com',
    description: 'Browser-based AI workspace for voice cloning, text-to-speech generation, audio enhancement and video captioning.',
    ...(links.length ? { sameAs: links } : {}),
  };
};

export const website = () => ({
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: 'ORYN Engine',
  url: BASE_URL,
  inLanguage: 'en',
  publisher: { '@id': ORG_ID },
});

/* A free web application. Offer price 0 is only emitted while no paid
   plan exists. */
export const softwareApplication = ({ name, path, description, subCategory, featureList = [], inLanguage }) => ({
  '@type': 'SoftwareApplication',
  '@id': `${BASE_URL}${path}#software`,
  name,
  url: `${BASE_URL}${path}`,
  description,
  applicationCategory: 'MultimediaApplication',
  ...(subCategory ? { applicationSubCategory: subCategory } : {}),
  operatingSystem: 'Web browser',
  isAccessibleForFree: true,
  ...(!PLANS.paidPlansAvailable ? { offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } } : {}),
  ...(inLanguage ? { inLanguage } : {}),
  ...(featureList.length ? { featureList } : {}),
  publisher: { '@id': ORG_ID },
});

export const breadcrumbList = items => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: `${BASE_URL}${it.path}`,
  })),
});

export const faqPage = faqs => ({
  '@type': 'FAQPage',
  mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

/* Wraps one or more nodes in a single JSON-LD document. */
export const graph = nodes => ({ '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) });
