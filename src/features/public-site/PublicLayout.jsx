// Rentel Rexx public website shell: header, mobile menu, footer.
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Phone, Mail, MapPin, Clock, UserRound } from 'lucide-react';
import { Button, LoadingBlock, Wordmark } from '../../components/ui';
import { useDB, useCurrentUser } from '../../hooks/useData';
import './public.css';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/fleet', label: 'Our Fleet' },
  { to: '/services', label: 'Services' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

const PORTAL_HOME = { customer: '/account', driver: '/driver', dispatcher: '/ops', support: '/support', admin: '/admin', superadmin: '/admin' };

/** Scroll to top on navigation; honour #hash anchors. */
function useScrollManagement() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let tries = 0;
      const seek = () => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ block: 'start' });
        else if (tries++ < 20) setTimeout(seek, 60); // lazy pages may still be loading
      };
      seek();
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
}

function useScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > threshold);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [threshold]);
  return scrolled;
}

function MobileMenu({ open, onClose, toggleRef, account }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first = panelRef.current?.querySelector('.pub-mobile-nav a');
    first?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(true); return; }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll('a[href], button:not([disabled])')];
      if (!items.length) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, toggleRef]);

  if (!open) return null;
  return (
    <div className="pub-mobile-menu" role="dialog" aria-modal="true" aria-label="Site menu" id="pub-mobile-menu" ref={panelRef}>
      <div className="pub-mobile-menu-head">
        <Wordmark size="sm" tagline={false} />
        <button type="button" className="pub-burger" onClick={() => onClose(true)} aria-label="Close menu">
          <X aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Main" className="pub-mobile-nav">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={() => onClose(false)}>{n.label}</NavLink>
        ))}
        <NavLink to="/faqs" onClick={() => onClose(false)}>FAQs</NavLink>
      </nav>
      <div className="pub-mobile-menu-actions">
        <Button variant="gold" size="lg" block to="/book" onClick={() => onClose(false)}>Book a Ride</Button>
        <Button variant="outline-light" size="lg" block to={account.to} icon={UserRound} onClick={() => onClose(false)}>{account.label}</Button>
      </div>
    </div>
  );
}

export default function PublicLayout() {
  const db = useDB();
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const scrolled = useScrolled();
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef(null);
  useScrollManagement();

  const closeMenu = useCallback((restoreFocus) => {
    setMenuOpen(false);
    if (restoreFocus) setTimeout(() => toggleRef.current?.focus());
  }, []);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1121px)');
    const on = () => mq.matches && setMenuOpen(false);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);

  const account = user
    ? { to: PORTAL_HOME[user.role] || '/account', label: 'My account' }
    : { to: '/signin', label: 'Sign In' };
  const transparent = isHome && !scrolled && !menuOpen;
  const company = db.settings.company;
  const services = db.settings.services || [];
  const year = new Date().getFullYear();

  return (
    <div className={`pub ${isHome ? 'pub-is-home' : ''}`}>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className={`pub-header ${transparent ? 'is-transparent' : 'is-solid'} ${scrolled ? 'is-compact' : ''}`}>
        <div className="pub-demo-strip" aria-hidden={scrolled || undefined}>
          Frontend demonstration — sample content and data
        </div>
        <div className="container pub-header-bar">
          <Wordmark />
          <nav aria-label="Main" className="pub-nav">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="pub-nav-link">{n.label}</NavLink>
            ))}
          </nav>
          <div className="pub-header-actions">
            <Link to={account.to} className="pub-signin">{account.label}</Link>
            <Button variant="gold" to="/book" className="pub-header-book">Book a Ride</Button>
            <button
              ref={toggleRef}
              type="button"
              className="pub-burger"
              aria-expanded={menuOpen}
              aria-controls="pub-mobile-menu"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={closeMenu} toggleRef={toggleRef} account={account} />

      <main id="main" className="pub-main" tabIndex={-1}>
        <Suspense fallback={<div className="pub-loading"><LoadingBlock /></div>}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="pub-footer">
        <div className="container">
          <div className="pub-footer-grid">
            <div className="pub-footer-brand">
              <Wordmark />
              <p>
                Chauffeur-driven travel across Melbourne — airport transfers, corporate travel, hourly hire and special
                occasions, with every request reviewed and confirmed by the Rentel Rexx team.
              </p>
              <Button variant="gold" to="/book">Book a Ride</Button>
            </div>
            <div>
              <h2 className="pub-footer-title">Services</h2>
              <ul className="pub-footer-links">
                {services.map((s) => (
                  <li key={s.id}><Link to={`/services#${s.id}`}>{s.title}</Link></li>
                ))}
                <li><Link to="/fleet">Our fleet</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="pub-footer-title">Company</h2>
              <ul className="pub-footer-links">
                <li><Link to="/about">About Rentel Rexx</Link></li>
                <li><Link to="/how-it-works">How it works</Link></li>
                <li><Link to="/faqs">FAQs</Link></li>
                <li><Link to="/contact">Contact</Link></li>
                <li><Link to="/privacy">Privacy</Link></li>
                <li><Link to="/terms">Terms</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="pub-footer-title">Contact</h2>
              <ul className="pub-footer-contact">
                <li><Phone aria-hidden="true" /><span><span className="sr-only">Phone: </span>{company.phone} <em>(placeholder)</em></span></li>
                <li><Mail aria-hidden="true" /><span><span className="sr-only">Email: </span>{company.email} <em>(placeholder)</em></span></li>
                <li><MapPin aria-hidden="true" /><span><span className="sr-only">Address: </span>{company.address}</span></li>
                <li><Clock aria-hidden="true" /><span><span className="sr-only">Hours: </span>{company.hours}</span></li>
              </ul>
            </div>
          </div>
          <div className="pub-footer-base">
            <p>© {year} Rentel Rexx. All rights reserved.</p>
            <p className="pub-footer-credits">
              Frontend demonstration with sample content. Photography via Unsplash (Unsplash License). To be replaced with Rentel Rexx's approved media.
            </p>
            <Link to="/staff/signin" className="pub-footer-staff">Employee sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
