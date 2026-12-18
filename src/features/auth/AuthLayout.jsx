import { forwardRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { Wordmark, Input } from '../../components/ui';
import { photoUrl, PHOTOS } from '../../assets/media';
import './auth.css';

/**
 * Full-screen split layout for Rentel Rexx sign-in screens.
 * Navy photo panel on the left (hidden on small screens), form column on the right.
 */
export default function AuthLayout({ variant, photo = 'interior', eyebrow, headline, copy, points = [], topRight, children }) {
  const src = photoUrl(photo, 1400);
  const alt = PHOTOS[photo]?.alt || '';
  return (
    <div className={`auth${variant === 'staff' ? ' staff' : ''}`}>
      <aside className="auth-visual" aria-label="About Rentel Rexx">
        <img src={src} alt="" loading="eager" />
        <Wordmark to="/" />
        <div className="auth-visual-copy fade-up">
          {eyebrow && <p className="eyebrow mb-0">{eyebrow}</p>}
          <h2>{headline}</h2>
          {copy && <p>{copy}</p>}
          {points.length > 0 && (
            <ul className="auth-visual-list">
              {points.map((p) => <li key={p}><Check aria-hidden="true" /> <span>{p}</span></li>)}
            </ul>
          )}
        </div>
        <div className="auth-visual-foot">
          <span>Frontend demonstration · data stays in this browser</span>
          <span className="sr-only">Photo: {alt}</span>
          <Link to="/">rentelrexx — public site</Link>
        </div>
      </aside>
      <main className="auth-main" id="main">
        <div className="auth-mobile-brand">
          <img src={photoUrl(photo, 800)} alt="" />
          <Wordmark to="/" size="sm" />
        </div>
        <div className="auth-topline">
          <Link to="/"><ArrowLeft aria-hidden="true" /> Back to Rentel Rexx</Link>
          {topRight}
        </div>
        <div className="auth-card fade-up">{children}</div>
      </main>
    </div>
  );
}

/** Password input with a show/hide toggle. Pass through Field like any input. */
export const PasswordInput = forwardRef(function PasswordInput(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <Input ref={ref} type={show ? 'text' : 'password'} {...props} />
      <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
});
