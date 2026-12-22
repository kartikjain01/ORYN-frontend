import { Check, Pipette, RotateCcw, Type } from 'lucide-react';
import Dropdown from './Dropdown';
import { EXTRA_COLORS, FONT_OPTIONS, FONT_SIZE } from './captionConfig';

const Label = ({ children, value }) => (
  <div className="flex items-center justify-between mb-2">
    <span className="text-[12px] font-semibold text-slate-700">{children}</span>
    {value !== undefined && <span className="text-[12px] font-semibold text-blue-700 tabular-nums">{value}</span>}
  </div>
);

const isLight = hex => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150;
};

function Swatch({ color, title, selected, onClick, children }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title} aria-pressed={selected}
      className={`relative w-7 h-7 rounded-full flex items-center justify-center outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : 'ring-1 ring-slate-300 hover:scale-110'}`}
      style={{ background: color, color: isLight(color) ? '#0f172a' : '#ffffff' }}>
      {selected ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : children}
    </button>
  );
}

function ColorRow({ label, value, defaultColor, onChange }) {
  const custom = value && !EXTRA_COLORS.some(c => c.id === value);
  const name = !value ? 'Style default' : custom ? value.toUpperCase() : EXTRA_COLORS.find(c => c.id === value).name;
  return (
    <div role="group" aria-label={label}>
      <Label value={name}>{label}</Label>
      <div className="flex items-center gap-2 flex-wrap">
        <Swatch color={defaultColor} title={`Style default (${defaultColor.toUpperCase()})`} selected={!value} onClick={() => onChange('')}>
          <span className="text-[8px] font-bold" aria-hidden="true">DEF</span>
        </Swatch>
        {EXTRA_COLORS.map(c => <Swatch key={c.id} color={c.id} title={c.name} selected={value === c.id} onClick={() => onChange(c.id)} />)}
        <label title="Custom colour"
          className={`relative w-7 h-7 rounded-full flex items-center justify-center cursor-pointer focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 ${custom ? 'ring-2 ring-blue-500 ring-offset-2' : 'ring-1 ring-slate-300 bg-white text-slate-600 hover:scale-110 transition-transform'}`}
          style={custom ? { background: value, color: isLight(value) ? '#0f172a' : '#ffffff' } : undefined}>
          <Pipette size={12} aria-hidden="true" />
          <input type="color" aria-label={`Custom ${label.toLowerCase()}`} value={value || defaultColor} onChange={e => onChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        </label>
      </div>
    </div>
  );
}

function Slider({ label, min, max, value, onChange }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="relative h-7 mx-3.5">
      <input type="range" aria-label={label} min={min} max={max} step={1} value={value} onChange={e => onChange(+e.target.value)}
        className="peer absolute -inset-x-3.5 inset-y-0 w-[calc(100%+1.75rem)] h-full opacity-0 cursor-pointer z-10" />
      <div className="absolute top-1/2 -translate-y-1/2 inset-x-0 h-[5px] rounded-full bg-slate-200" />
      <div className="absolute top-1/2 -translate-y-1/2 left-0 h-[5px] rounded-full bg-gradient-to-r from-blue-500 to-indigo-600" style={{ width: `${pct}%` }} />
      <div className="absolute top-0 w-7 h-7 -translate-x-1/2 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shadow-[0_2px_8px_rgba(37,99,235,0.4)] peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400 peer-focus-visible:ring-offset-2" style={{ left: `${pct}%` }}>{value}</div>
    </div>
  );
}

const Option = ({ selected, onClick, children }) => (
  <button type="button" aria-pressed={selected} onClick={onClick}
    className={`flex-1 h-10 rounded-xl ring-1 text-[12.5px] font-semibold flex items-center justify-center gap-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-400 ${selected ? 'ring-blue-400 bg-blue-50 text-blue-700' : 'ring-slate-200 bg-white text-slate-700 hover:ring-slate-300'}`}>
    {children}
  </button>
);

const PositionIcon = ({ pos }) => (
  <svg width="12" height="18" viewBox="0 0 12 18" fill="none" aria-hidden="true">
    <rect x="0.75" y="0.75" width="10.5" height="16.5" rx="2" stroke="currentColor" strokeWidth="1.2" opacity="0.55" />
    <rect x="3" y={{ top: 3.5, center: 8, bottom: 12.5 }[pos]} width="6" height="2" rx="1" fill="currentColor" />
  </svg>
);

export default function CustomiseTab({ style, custom, onChange, onReset, isDefault, disabled }) {
  const words = style.maxWords;
  return (
    <fieldset disabled={disabled} className="space-y-6 pb-1 min-w-0">
      <ColorRow label="Text colour" value={custom.textColor} defaultColor={style.text} onChange={v => onChange({ textColor: v })} />

      {style.highlight ? (
        <ColorRow label="Highlight colour" value={custom.highlightColor} defaultColor={style.highlight} onChange={v => onChange({ highlightColor: v })} />
      ) : (
        <div><Label>Highlight colour</Label><p className="text-[12px] text-slate-500">{style.name} does not use a highlight colour.</p></div>
      )}

      {style.id === 'capcut' && (
        <Dropdown label="Font style" icon={Type} value={custom.fontName} options={FONT_OPTIONS} onChange={v => onChange({ fontName: v })} disabled={disabled} />
      )}

      <div role="group" aria-label="Font size">
        <Label value={custom.fontMode === 'manual' ? custom.fontSize : 'Auto'}>Font size</Label>
        <div className="flex gap-2">
          <Option selected={custom.fontMode === 'auto'} onClick={() => onChange({ fontMode: 'auto' })}>Auto</Option>
          <Option selected={custom.fontMode === 'manual'} onClick={() => onChange({ fontMode: 'manual' })}>Manual</Option>
        </div>
        {custom.fontMode === 'manual' ? (
          <div className="mt-3"><Slider label="Font size" min={FONT_SIZE.min} max={FONT_SIZE.max} value={custom.fontSize} onChange={v => onChange({ fontSize: v })} /></div>
        ) : (
          <p className="mt-2 text-[11.5px] text-slate-500">Sized for this style and the script of your captions.</p>
        )}
      </div>

      <div role="group" aria-label="Maximum words per line">
        <Label value={words ? (custom.maxWords ?? `${words.default} (default)`) : 'Automatic'}>Maximum words per line</Label>
        {words ? (
          <Slider label="Maximum words per line" min={words.min} max={words.max} value={custom.maxWords ?? words.default} onChange={v => onChange({ maxWords: v })} />
        ) : (
          <p className="text-[12px] text-slate-500">{style.name} sets its line length automatically.</p>
        )}
      </div>

      <div role="group" aria-label="Caption position">
        <Label>Caption position</Label>
        <div className="flex gap-2">
          {['top', 'center', 'bottom'].map(pos => (
            <Option key={pos} selected={custom.position === pos} onClick={() => onChange({ position: pos })}>
              <PositionIcon pos={pos} /><span className="capitalize">{pos}</span>
            </Option>
          ))}
        </div>
      </div>

      <button type="button" onClick={onReset} disabled={isDefault}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-40 disabled:pointer-events-none transition-colors">
        <RotateCcw size={13} aria-hidden="true" /> Reset to default
      </button>
    </fieldset>
  );
}
