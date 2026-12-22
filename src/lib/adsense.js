/* AdSense loading, gated by cookie consent.

   The AdSense script is loaded only by <AdUnit>, i.e. only on pages that
   contain an ad slot (homepage, blog index, blog posts) and only after the
   visitor accepted cookies. It is never loaded on authentication, app,
   loading, error or 404 screens, so neither manual units nor Auto ads can
   appear there on a fresh page load. */

export const ADSENSE_CLIENT = 'ca-pub-5987892460338515';
export const CONSENT_KEY = 'cookie-consent';
export const CONSENT_EVENT = 'oryn:cookie-consent';

export const hasAdConsent = () => {
  try { return localStorage.getItem(CONSENT_KEY) === 'accepted'; } catch { return false; }
};

export function loadAdSenseScript() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('script[src*="adsbygoogle"]')) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  s.crossOrigin = 'anonymous';
  document.head.appendChild(s);
}
