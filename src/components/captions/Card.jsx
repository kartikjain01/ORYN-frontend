export function Card({ children, className = '', ...rest }) {
  return (
    <section className={`relative bg-white rounded-[20px] border border-slate-200/70 shadow-[0_8px_32px_rgba(15,23,42,0.05)] ${className}`} {...rest}>
      <div className="absolute top-0 left-6 right-6 h-[3px] rounded-b-full bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-600 opacity-80" />
      {children}
    </section>
  );
}

export function CardIcon({ icon }) {
  const Icon = icon;
  return (
    <div className="w-8 h-8 shrink-0 rounded-xl bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-200/40 flex items-center justify-center">
      <Icon size={15} className="text-blue-600" aria-hidden="true" />
    </div>
  );
}
