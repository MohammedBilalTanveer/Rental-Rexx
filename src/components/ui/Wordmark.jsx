import { Link } from 'react-router-dom';

/** Temporary text-based Rentel Rexx wordmark (replace with the official logo when supplied). */
export function Wordmark({ to = '/', size, tagline = true, className = '' }) {
  return (
    <Link to={to} className={`wordmark ${size || ''} ${className}`} aria-label="Rentel Rexx — home">
      <span className="wordmark-mark" aria-hidden="true"><span>RR</span></span>
      <span className="wordmark-text">
        <span className="wordmark-name">Rentel Rexx</span>
        {tagline && <span className="wordmark-tag">Chauffeur · Melbourne</span>}
      </span>
    </Link>
  );
}
