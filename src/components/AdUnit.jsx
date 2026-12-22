import { useEffect, useRef, useState } from 'react';
import { ADSENSE_CLIENT, CONSENT_EVENT, hasAdConsent, loadAdSenseScript } from '../lib/adsense';

const FORMATS = {
  banner: { style: { display: 'block', width: '100%', height: '90px' }, slot: '8861918058' },
  rectangle: { style: { display: 'inline-block', width: '336px', height: '280px' }, slot: '8861918058' },
  responsive: { style: { display: 'block' }, slot: '8861918058', responsive: true },
};

/* Renders nothing until the visitor has accepted cookies. Place it only
   inside finished content (never in loading, empty, error or auth
   states): mounting it is what loads the AdSense script. */
export default function AdUnit({ format = 'responsive', className = '' }) {
  const pushed = useRef(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const enable = () => {
      if (!hasAdConsent()) return;
      loadAdSenseScript();
      setShow(true);
    };
    enable();
    window.addEventListener(CONSENT_EVENT, enable);
    return () => window.removeEventListener(CONSENT_EVENT, enable);
  }, []);

  /* Push only after the <ins> element is in the DOM. */
  useEffect(() => {
    if (!show || pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      setShow(false);
    }
  }, [show]);

  if (!show) return null;

  const config = FORMATS[format] || FORMATS.responsive;

  return (
    <div className={`ad-unit overflow-hidden ${className}`}>
      <ins
        className="adsbygoogle"
        style={config.style}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={config.slot}
        {...(config.responsive ? { 'data-ad-format': 'auto', 'data-full-width-responsive': 'true' } : {})}
      />
    </div>
  );
}
