import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { Menu, Bell, LogOut, ChevronDown, RotateCcw, ExternalLink, LayoutGrid, User as UserIcon } from 'lucide-react';
import { useDB, useCurrentUser } from '../hooks/useData';
import { Wordmark, Avatar, ConfirmDialog, useToast, LoadingBlock } from '../components/ui';
import { PORTALS, PORTAL_SWITCHER } from './navigation';
import { ROLE_LABELS, OPEN_TICKET_STATUSES, PENDING_BOOKING_STATUSES } from '../data/constants';
import { signOut } from '../services/auth';
import { resetDemoData } from '../services/settings';

export default function PortalLayout({ portal }) {
  const cfg = PORTALS[portal];
  const db = useDB();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => { setNavOpen(false); setMenuOpen(false); window.scrollTo(0, 0); }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => { if (!menuRef.current?.contains(e.target)) setMenuOpen(false); };
    const esc = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [menuOpen]);

  const counts = useMemo(() => ({
    unread: db.notifications.filter((n) => n.userId === user?.id && !n.read).length,
    openTickets: db.tickets.filter((t) => OPEN_TICKET_STATUSES.includes(t.status)).length,
    pendingBookings: db.bookings.filter((b) => PENDING_BOOKING_STATUSES.includes(b.status)).length,
  }), [db, user]);

  if (!user) return null;
  const doSignOut = () => {
    signOut();
    navigate(user.role === 'customer' ? '/signin' : '/staff/signin', { replace: true });
  };
  const doReset = () => {
    resetDemoData();
    setConfirmReset(false);
    toast.success('Demo data has been reset to the original sample records.');
  };
  const groups = cfg.groups.filter((g) => !g.roles || g.roles.includes(user.role));
  const switcher = PORTAL_SWITCHER.filter((p) => p.roles.includes(user.role) && !location.pathname.startsWith(p.to));

  return (
    <div className={`portal${navOpen ? ' nav-open' : ''}`}>
      <a href="#portal-main" className="skip-link">Skip to content</a>
      <aside className="sidebar" aria-label={`${cfg.label} navigation`}>
        <div className="sidebar-brand">
          <Wordmark to={cfg.base} size="sm" />
          <span className="sidebar-portal">{cfg.label}</span>
        </div>
        <nav>
          {groups.map((g, i) => (
            <div className="nav-group" key={i}>
              {g.title && <div className="nav-group-title">{g.title}</div>}
              {g.items.map((it) => (
                <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                  <it.icon aria-hidden="true" />
                  <span>{it.label}</span>
                  {it.badge && counts[it.badge] > 0 && <span className="nav-count" aria-label={`${counts[it.badge]} items`}>{counts[it.badge]}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot stack-sm">
          <span>Frontend demonstration · sample data only</span>
          <div className="cluster" style={{ gap: 12 }}>
            <Link to="/">View public website</Link>
            <button type="button" onClick={() => setConfirmReset(true)}>Reset demo data</button>
          </div>
        </div>
      </aside>
      <div className="sidebar-backdrop" onClick={() => setNavOpen(false)} aria-hidden="true" />

      <div className="portal-main">
        <header className="topbar">
          <button type="button" className="icon-btn menu-toggle" onClick={() => setNavOpen(true)} aria-label="Open navigation" aria-expanded={navOpen}>
            <Menu />
          </button>
          <span className="topbar-title">Rentel Rexx · {cfg.label}</span>
          <div className="topbar-right">
            <Link to={`${cfg.base}/notifications`} className="icon-btn" aria-label={`Notifications${counts.unread ? `, ${counts.unread} unread` : ''}`}>
              <Bell />
              {counts.unread > 0 && <span className="dot">{counts.unread > 9 ? '9+' : counts.unread}</span>}
            </Link>
            <div ref={menuRef} style={{ position: 'relative' }}>
              <button type="button" className="user-chip" onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen}>
                <Avatar name={user.name} navy={user.role !== 'customer'} />
                <span className="who"><strong>{user.name}</strong><span>{ROLE_LABELS[user.role]}</span></span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              {menuOpen && (
                <div className="menu" role="menu">
                  {(portal === 'account' || portal === 'driver') && (
                    <Link role="menuitem" to={`${cfg.base}/profile`}><UserIcon /> Profile</Link>
                  )}
                  {switcher.map((p) => (
                    <Link role="menuitem" key={p.to} to={p.to}><LayoutGrid /> {p.label}</Link>
                  ))}
                  <Link role="menuitem" to="/"><ExternalLink /> Public website</Link>
                  <button role="menuitem" type="button" onClick={() => { setMenuOpen(false); setConfirmReset(true); }}><RotateCcw /> Reset demo data</button>
                  <div className="menu-sep" />
                  <button role="menuitem" type="button" onClick={doSignOut}><LogOut /> Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="portal-main" className="portal-content" tabIndex={-1}>
          <Suspense fallback={<LoadingBlock />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset demo data?"
        message="All bookings, accounts, tickets and settings will return to the original Rentel Rexx sample records. Changes made in this browser will be lost."
        confirmLabel="Reset demo data"
        danger
        onConfirm={doReset}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}
