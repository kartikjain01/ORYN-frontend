/* Article table of contents. Pass the same { id, title } list used for
   the section headings so anchors always match. */
export default function TableOfContents({ sections }) {
  return (
    <nav aria-labelledby="toc-heading" className="not-prose my-8 rounded-2xl border border-line bg-card p-5 sm:p-6">
      <p id="toc-heading" className="mb-3! text-[13px] font-semibold uppercase tracking-wider text-fg-muted">
        In this guide
      </p>
      <ol className="mb-0! grid gap-x-6 gap-y-1.5 pl-5! text-[14px] sm:grid-cols-2">
        {sections.map(s => (
          <li key={s.id} className="mb-0!">
            <a href={`#${s.id}`} className="no-underline! hover:underline!">{s.title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
