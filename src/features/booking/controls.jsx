// Booking form controls. Each forwards the id / aria-* props that <Field> injects to its focusable element.
import { forwardRef, useState } from 'react';
import { AlertCircle, MapPin, Minus, Plus } from 'lucide-react';
import { COUNTRY_CODES } from '../../data/constants';

const cx = (...c) => c.filter(Boolean).join(' ');

/**
 * Address input with simulated autocomplete (ARIA 1.2 combobox + listbox).
 * Suggestions come from sample Melbourne places — no real address lookup.
 */
export const AddressField = forwardRef(function AddressField(
  { id, value, onChange, suggestions = [], placeholder, ...aria },
  ref
) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = `${id}-listbox`;
  const q = (value || '').trim().toLowerCase();
  const matches = (q
    ? suggestions.filter((s) => s.toLowerCase().includes(q) && s.toLowerCase() !== q)
    : suggestions
  ).slice(0, 6);
  const expanded = open && matches.length > 0;

  const choose = (s) => {
    onChange(s);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) { setOpen(true); setActive(0); return; }
      setActive((a) => (matches.length ? (a + 1) % matches.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { setOpen(true); setActive(matches.length - 1); return; }
      setActive((a) => (matches.length ? (a <= 0 ? matches.length - 1 : a - 1) : -1));
    } else if (e.key === 'Enter') {
      if (expanded && active >= 0 && matches[active]) { e.preventDefault(); choose(matches[active]); }
    } else if (e.key === 'Escape') {
      if (expanded) { e.preventDefault(); e.stopPropagation(); setOpen(false); setActive(-1); }
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className="bk-combo">
      <MapPin className="bk-combo-icon" aria-hidden="true" />
      <input
        ref={ref}
        id={id}
        className="input"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onKeyDown={onKeyDown}
        onBlur={() => { setOpen(false); setActive(-1); }}
        {...aria}
      />
      <ul id={listId} role="listbox" aria-label="Suggested addresses (simulated)" className="bk-combo-list" hidden={!expanded}>
        {expanded && matches.map((m, i) => (
          <li
            key={m}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            className={cx('bk-combo-opt', i === active && 'is-active')}
            onMouseDown={(e) => { e.preventDefault(); choose(m); }}
            onMouseEnter={() => setActive(i)}
          >
            <MapPin aria-hidden="true" />
            <span>{m}</span>
          </li>
        ))}
        {expanded && <li role="presentation" className="bk-combo-note">Address lookup simulated — sample Melbourne places</li>}
      </ul>
    </div>
  );
});

/** Number stepper with large touch targets. */
export const Stepper = forwardRef(function Stepper({ id, value, onChange, min = 0, max = 99, unit, ...aria }, ref) {
  const n = Number(value);
  const set = (v) => onChange(Math.min(max, Math.max(min, v)));
  const label = aria['aria-label'] || unit || 'value';
  return (
    <div className="bk-stepper">
      <button type="button" onClick={() => set((Number.isFinite(n) ? n : min) - 1)} disabled={n <= min} aria-label={`Decrease ${label}`}>
        <Minus aria-hidden="true" />
      </button>
      <input
        ref={ref}
        id={id}
        className="input"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        {...aria}
      />
      <button type="button" onClick={() => set((Number.isFinite(n) ? n : min) + 1)} disabled={n >= max} aria-label={`Increase ${label}`}>
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
});

/** Country calling code + mobile number. The id goes to the number input. */
export const PhoneInput = forwardRef(function PhoneInput({ id, value, onChange, countryCode, onCountryChange, ...aria }, ref) {
  return (
    <div className="input-group bk-phone">
      <select className="select" aria-label="Country calling code" value={countryCode} onChange={(e) => onCountryChange(e.target.value)} autoComplete="tel-country-code">
        {COUNTRY_CODES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
      </select>
      <input ref={ref} id={id} className="input" type="tel" inputMode="tel" autoComplete="tel-national" value={value} onChange={(e) => onChange(e.target.value)} placeholder="412 345 678" {...aria} />
    </div>
  );
});

/** Radio group as a fieldset with legend, hint and error. The first radio receives `${idBase}` for focus. */
export function ChoiceGroup({ idBase, legend, name, options, value, onChange, error, hint, required, className, children }) {
  const errId = error ? `${idBase}-err` : undefined;
  const hintId = hint ? `${idBase}-hint` : undefined;
  return (
    <fieldset className={cx('bk-fieldset', className)} aria-describedby={[hintId, errId].filter(Boolean).join(' ') || undefined}>
      <legend className="label">
        {legend}
        {required && <span className="req" aria-hidden="true">*</span>}
      </legend>
      <div className="segmented bk-segmented">
        {options.map((o, i) => (
          <label key={o.value}>
            <input
              type="radio"
              id={i === 0 ? idBase : undefined}
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              aria-invalid={error ? 'true' : undefined}
            />
            {o.icon && <o.icon aria-hidden="true" />}
            {o.label}
          </label>
        ))}
      </div>
      {children}
      {hint && !error && <span className="field-hint" id={hintId}>{hint}</span>}
      {error && <span className="field-error" id={errId} role="alert"><AlertCircle size={13} aria-hidden="true" /> {error}</span>}
    </fieldset>
  );
}

/** Consent checkbox with its own error message. */
export function ConsentCheck({ id, checked, onChange, error, children }) {
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className="bk-consent">
      <label className="check" htmlFor={id}>
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={error ? 'true' : undefined} aria-describedby={errId} aria-required="true" />
        <span>{children} <span className="req" aria-hidden="true">*</span></span>
      </label>
      {error && <span className="field-error" id={errId} role="alert"><AlertCircle size={13} aria-hidden="true" /> {error}</span>}
    </div>
  );
}
