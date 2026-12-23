import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/* Accessible select: focus stays on the button, options are announced through
   aria-activedescendant. options: { value, label, desc?, disabled?, css? }
   note: { text, onRetry? } shown below the options. alignRight: the list grows to the left. */
export default function Dropdown({ label, icon: Icon, value, options, onChange, disabled, note, up, alignRight, inlineDesc, hideLabel }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const selected = options.find(o => o.value === value) || options[0];

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  // Safari does not focus a clicked button, so onBlur alone would leave the list open there.
  useEffect(() => {
    if (!open) return;
    const close = e => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const show = () => { setActive(Math.max(0, options.findIndex(o => o.value === value))); setOpen(true); buttonRef.current?.focus(); };
  const choose = o => { if (o.disabled) return; onChange(o.value); setOpen(false); };
  const move = (from, dir) => {
    for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (!options[i].disabled) { setActive(i); return; }
  };

  const onKeyDown = e => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    if (e.target !== buttonRef.current) return; // the Retry button handles its own keys
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(active, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(active, -1); }
    else if (e.key === 'Home') { e.preventDefault(); move(-1, 1); }
    else if (e.key === 'End') { e.preventDefault(); move(options.length, -1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(options[active]); }
  };

  return (
    <div ref={rootRef} className="relative min-w-0">
      <span id={`${id}-label`} className={hideLabel ? 'sr-only' : 'text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5'}>
        {Icon && <Icon size={12} aria-hidden="true" />}{label}
      </span>
      <button
        ref={buttonRef} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-value`} aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled} onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown} onBlur={() => setOpen(false)}
        className="w-full h-10 px-3 rounded-xl bg-white ring-1 ring-slate-200 text-left text-[12.5px] font-semibold text-slate-800 flex items-center gap-2 outline-none transition-shadow hover:ring-slate-300 focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span id={`${id}-value`} className="truncate flex-1" style={selected.css ? { fontFamily: `"${selected.css}", sans-serif` } : undefined}>
          {selected.label}{inlineDesc && selected.desc && <span className="font-normal text-slate-500"> — {selected.desc}</span>}
        </span>
        <ChevronDown size={15} aria-hidden="true" className={`shrink-0 text-slate-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div onMouseDown={e => e.preventDefault()}
          className={`absolute z-40 ${alignRight ? 'right-0' : 'left-0'} w-full min-w-[230px] bg-white border border-slate-200 rounded-xl shadow-[0_10px_40px_rgba(15,23,42,0.14)] overflow-hidden ${up ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}>
          <ul ref={listRef} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="p-1 max-h-[280px] overflow-y-auto caption-scroll">
            {options.map((o, i) => (
              <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={o.value === value} aria-disabled={o.disabled || undefined}
                onMouseEnter={() => !o.disabled && setActive(i)} onClick={() => choose(o)}
                className={`flex items-start gap-2 px-2.5 py-2 rounded-lg transition-colors ${o.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${o.value === value ? 'bg-blue-50' : i === active && !o.disabled ? 'bg-slate-100' : ''}`}>
                <Check size={14} strokeWidth={3} aria-hidden="true" className={`mt-0.5 shrink-0 text-blue-600 ${o.value === value ? '' : 'invisible'}`} />
                <span className="min-w-0">
                  <span className={`block text-[12.5px] font-semibold ${o.value === value ? 'text-blue-700' : 'text-slate-800'}`} style={o.css ? { fontFamily: `"${o.css}", sans-serif` } : undefined}>{o.label}</span>
                  {o.desc && <span className="block text-[11px] text-slate-500 leading-snug">{o.desc}</span>}
                </span>
              </li>
            ))}
          </ul>
          {note && (
            <p role="status" className="px-3 py-2 border-t border-slate-100 text-[11px] text-slate-500 leading-snug">
              {note.text}
              {note.onRetry && <button type="button" tabIndex={-1} onClick={note.onRetry} className="ml-1.5 font-semibold text-blue-600 hover:text-blue-700">Retry</button>}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
