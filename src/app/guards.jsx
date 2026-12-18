import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useCurrentUser, useSession, useTitle } from '../hooks/useData';
import { PORTAL_ACCESS, ROLE_HOME, ROLE_LABELS } from '../data/constants';
import { signOut } from '../services/auth';
import { Wordmark, Button } from '../components/ui';

/**
 * Frontend-only route guard. Hides screens that do not belong to the signed-in role.
 * NOT production security — a backend must re-check every request.
 */
export function RequireRole({ portal, children }) {
  const session = useSession();
  const user = useCurrentUser();
  const location = useLocation();
  const allowed = PORTAL_ACCESS[portal] || [];
  const loginPath = portal === 'account' ? '/signin' : '/staff/signin';

  if (!session) return <Navigate to={loginPath} replace state={{ from: location.pathname + location.search }} />;
  if (!user || user.status !== 'active') {
    // Session points at a removed/disabled record (e.g. after Reset demo data). The next sign-in replaces it.
    return <Navigate to={loginPath} replace state={{ from: location.pathname, expired: true }} />;
  }
  if (!allowed.includes(user.role)) return <AccessDenied role={user.role} />;
  return children;
}

export function AccessDenied({ role }) {
  useTitle('Access restricted');
  return (
    <div className="center-screen">
      <div className="panel panel-body stack" style={{ maxWidth: 480, textAlign: 'center' }}>
        <div style={{ margin: '0 auto' }}><Wordmark /></div>
        <ShieldAlert size={36} style={{ margin: '8px auto 0', color: 'var(--gold-600)' }} aria-hidden="true" />
        <h1 style={{ fontSize: '1.75rem' }}>This area isn’t available to your role</h1>
        <p className="muted">You are signed in as <strong>{ROLE_LABELS[role]}</strong>. Rentel Rexx shows each team only the screens relevant to their role.</p>
        <div className="cluster" style={{ justifyContent: 'center' }}>
          <Button variant="primary" to={ROLE_HOME[role]}>Go to my portal</Button>
          <Button variant="ghost" onClick={() => signOut()}>Sign out</Button>
        </div>
        <p className="xs muted mb-0">Demo note: role protection here is interface-only and is not production security.</p>
      </div>
    </div>
  );
}

/** Send signed-in users from /signin pages to their portal. */
export function RedirectIfSignedIn({ children }) {
  const user = useCurrentUser();
  const location = useLocation();
  if (user && user.status === 'active') {
    // Only return to the requested page if this role may open that portal.
    const from = location.state?.from;
    const portal = from ? from.split('/')[1] : '';
    const ok = from && (PORTAL_ACCESS[portal]?.includes(user.role) || !PORTAL_ACCESS[portal]);
    return <Navigate to={ok ? from : ROLE_HOME[user.role]} replace />;
  }
  return children;
}

export function NotFound() {
  useTitle('Page not found');
  return (
    <div className="center-screen">
      <div className="stack" style={{ maxWidth: 460, textAlign: 'center', alignItems: 'center' }}>
        <Wordmark />
        <p className="eyebrow mt-6">404</p>
        <h1>We couldn’t find that page</h1>
        <p className="muted">The link may be out of date. Head back to the Rentel Rexx homepage or request a booking.</p>
        <div className="cluster" style={{ justifyContent: 'center' }}>
          <Button variant="primary" to="/">Back to home</Button>
          <Button variant="outline" to="/book">Book a Ride</Button>
        </div>
        <Link to="/staff/signin" className="xs muted">Employee sign in</Link>
      </div>
    </div>
  );
}
