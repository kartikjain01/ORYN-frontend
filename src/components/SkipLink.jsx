/* Keyboard users: first Tab stop on every page. Visually hidden until
   focused (standard accessibility pattern, not hidden SEO text). Moves
   focus to the page's <main> landmark. */
export default function SkipLink() {
  const skip = (e) => {
    const main = document.getElementById('main') || document.querySelector('main');
    if (!main) return;
    e.preventDefault();
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus();
    main.scrollIntoView();
  };
  return (
    <a
      href="#main"
      onClick={skip}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10000] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-900 focus:shadow-lg"
    >
      Skip to main content
    </a>
  );
}
