/* ============================================================
   OFFICIAL SOCIAL PROFILES — single source of truth

   Paste the full URL of ORYN Engine's own official profile for each
   platform. A platform with an empty or invalid URL is NOT rendered,
   so never put a placeholder or a platform homepage here.

   Example format (not real ORYN profiles):
     linkedin:  'https://www.linkedin.com/company/<company-slug>'
     x:         'https://x.com/<handle>'
     instagram: 'https://www.instagram.com/<handle>'
   ============================================================ */

export const SOCIAL_PROFILES = {
  linkedin: '',
  x: '',
  instagram: '',
};

/* Accept only https profile URLs on the platform's own domain, and
   reject bare homepages (a profile path is required). */
const ALLOWED_HOSTS = {
  linkedin: ['linkedin.com', 'www.linkedin.com'],
  x: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'],
  instagram: ['instagram.com', 'www.instagram.com'],
};

export function validProfileUrl(platform, url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return null;
    if (!ALLOWED_HOSTS[platform]?.includes(u.hostname)) return null;
    if (u.pathname.replace(/\/+$/, '') === '') return null;
    return u.toString();
  } catch {
    return null;
  }
}
