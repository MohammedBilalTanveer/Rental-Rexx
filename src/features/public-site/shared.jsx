// Shared building blocks for the Rentel Rexx public website.
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '../../components/ui';
import { photoUrl, PHOTOS, FALLBACK_VEHICLE_IMAGE } from '../../assets/media';
import { vehicleImage, vehicleName } from '../../services/fleet';

const cx = (...c) => c.filter(Boolean).join(' ');

/** Vehicles shown on the public website (approved for display and not retired). */
export const publicVehicles = (db) => db.vehicles.filter((v) => v.showOnWebsite && v.status !== 'inactive');

/** Live `prefers-reduced-motion` preference. */
export function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/** Fades content in when it scrolls into view. Visible immediately without IntersectionObserver. */
export function Reveal({ as: As = 'div', className, children, delay = 0, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setShown(true); return undefined; }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) { setShown(true); io.disconnect(); }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <As ref={ref} className={cx('reveal', shown && 'is-visible', className)} style={delay ? { transitionDelay: `${delay}ms` } : undefined} {...rest}>
      {children}
    </As>
  );
}

/** Section heading: eyebrow + display title + optional intro. */
export function SectionHead({ eyebrow, title, intro, id, align, light, className }) {
  return (
    <div className={cx('pub-section-head', align === 'center' && 'is-center', light && 'is-light', className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 id={id}>{title}</h2>
      {intro && <p className="pub-lede">{intro}</p>}
    </div>
  );
}

/** Banner at the top of interior pages (sits directly beneath the navy header). */
export function PageHero({ eyebrow, title, intro, photoKey = 'nightRoad', children }) {
  return (
    <section className="pub-page-hero">
      <img className="pub-page-hero-img" src={photoUrl(photoKey, 1800)} alt="" aria-hidden="true" />
      <div className="container pub-page-hero-inner">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {intro && <p className="pub-page-hero-intro">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

/** Website photo with lazy loading and a descriptive alt from the media manifest. */
export function Photo({ k, w = 1200, alt, eager, className }) {
  return (
    <img
      className={className}
      src={photoUrl(k, w)}
      alt={alt ?? PHOTOS[k]?.alt ?? ''}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={(e) => { if (e.currentTarget.src !== FALLBACK_VEHICLE_IMAGE) e.currentTarget.src = FALLBACK_VEHICLE_IMAGE; }}
    />
  );
}

/** Vehicle photo with fallback artwork when the image fails. */
export function VehicleImage({ vehicle, w = 900, eager, className }) {
  return (
    <img
      className={className}
      src={vehicleImage(vehicle, w)}
      alt={`${vehicleName(vehicle)} — sample photo`}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={(e) => { if (e.currentTarget.src !== FALLBACK_VEHICLE_IMAGE) e.currentTarget.src = FALLBACK_VEHICLE_IMAGE; }}
    />
  );
}

/** Accessible FAQ accordion (button + aria-expanded + region). */
export function FaqAccordion({ faqs, headingLevel = 3 }) {
  const base = useId().replace(/:/g, '');
  const [open, setOpen] = useState(() => new Set());
  const H = `h${headingLevel}`;
  const toggle = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  if (!faqs?.length) return <p className="muted">Frequently asked questions will be published by Rentel Rexx soon.</p>;
  return (
    <div className="pub-faq">
      {faqs.map((f) => {
        const isOpen = open.has(f.id);
        const bid = `${base}-${f.id}-b`;
        const pid = `${base}-${f.id}-p`;
        return (
          <div className={cx('pub-faq-item', isOpen && 'is-open')} key={f.id}>
            <H className="pub-faq-q">
              <button type="button" id={bid} aria-expanded={isOpen} aria-controls={pid} onClick={() => toggle(f.id)}>
                <span>{f.q}</span>
                <ChevronDown aria-hidden="true" />
              </button>
            </H>
            <div id={pid} role="region" aria-labelledby={bid} className="pub-faq-a" hidden={!isOpen}>
              <p>{f.a}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Full-bleed photographic call to action. */
export function CtaBand({ title = 'Ready when you are.', text, photoKey = 'doorOpen', secondary }) {
  return (
    <section className="pub-cta-band" aria-labelledby="cta-band-title">
      <Photo k={photoKey} w={1800} className="pub-cta-band-img" alt="" />
      <div className="container pub-cta-band-inner">
        <Reveal>
          <p className="eyebrow">Book with Rentel Rexx</p>
          <h2 id="cta-band-title">{title}</h2>
          <p className="pub-cta-band-text">
            {text || 'Send a booking request in a few minutes. The Rentel Rexx team will review it and confirm your vehicle, chauffeur and fare with you.'}
          </p>
          <div className="cluster pub-cta-band-actions">
            <Button variant="gold" size="lg" to="/book">Book a Ride</Button>
            {secondary || <Button variant="outline-light" size="lg" to="/contact">Contact the team</Button>}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
