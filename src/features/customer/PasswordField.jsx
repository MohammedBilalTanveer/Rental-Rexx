import { useState } from 'react';
import { Field, Input } from '../../components/ui';

/** Labelled password input with a show/hide toggle (portal styling). */
export function PasswordField({ label, value, onChange, error, hint, className, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className={className} style={{ position: 'relative', minWidth: 0 }}>
      <Field label={label} required error={error} hint={hint}>
        <Input type={show ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} style={{ paddingRight: 64 }} />
      </Field>
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        aria-pressed={show}
        className="btn btn-ghost btn-sm"
        style={{ position: 'absolute', right: 6, top: 32 }}
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}
