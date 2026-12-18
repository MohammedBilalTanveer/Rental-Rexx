import { useState } from 'react';
import { FlaskConical, LogIn } from 'lucide-react';
import { Button, useToast } from '../../components/ui';
import { DEMO_ACCOUNTS } from '../../data/seed';
import { ROLE_LABELS } from '../../data/constants';
import { signInAsDemo } from '../../services/auth';

/**
 * One-click demo sign-in panel used on the customer and employee sign-in screens.
 * Credentials are visible on purpose — this is a frontend demonstration, not production security.
 * <DemoAccounts roles={['customer']} onSignedIn={(user) => ...} />
 */
export default function DemoAccounts({ roles, onSignedIn }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const accounts = DEMO_ACCOUNTS.filter((a) => roles.includes(a.role)).sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role));
  if (!accounts.length) return null;

  const go = async (acc) => {
    setBusy(acc.email);
    try {
      const user = await signInAsDemo(acc);
      toast.success(`Signed in as ${user.name} (${ROLE_LABELS[user.role]}).`);
      onSignedIn?.(user);
    } catch (e) {
      toast.error(e.message || 'Could not sign in with this demo account.');
      setBusy('');
    }
  };

  return (
    <section className="demo-accounts" aria-labelledby="demo-accounts-title">
      <div className="demo-accounts-head">
        <FlaskConical aria-hidden="true" />
        <div>
          <strong id="demo-accounts-title">Demo accounts</strong>
          <span>Development / demo credentials — not production security</span>
        </div>
      </div>
      <ul className="demo-list">
        {accounts.map((a) => (
          <li key={a.email} className="demo-item">
            <div className="meta">
              <strong>{a.label} · {a.name}</strong>
              <span className="mono">{a.email}</span> · <span className="mono">{a.password}</span>
            </div>
            <Button size="sm" variant="gold" icon={LogIn} loading={busy === a.email} disabled={!!busy && busy !== a.email} onClick={() => go(a)}>
              Sign in as {a.label}
            </Button>
          </li>
        ))}
      </ul>
      <p className="demo-pw mb-0">Shared demo password: <span className="mono">{accounts[0].password}</span>. These accounts exist only in this browser’s sample data.</p>
    </section>
  );
}
