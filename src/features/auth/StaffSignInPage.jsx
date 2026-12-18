import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, User } from 'lucide-react';
import { Button, Field, Input, Notice, useToast } from '../../components/ui';
import { useAction, useTitle } from '../../hooks/useData';
import { signIn } from '../../services/auth';
import { ROLE_HOME, ROLE_LABELS } from '../../data/constants';
import AuthLayout, { PasswordInput } from './AuthLayout';
import DemoAccounts from './DemoAccounts';

/** Only follow a "from" path that belongs to a staff portal. */
const STAFF_PREFIXES = ['/driver', '/ops', '/support', '/admin'];

export default function StaffSignInPage() {
  useTitle('Employee sign in');
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  const finish = (user) => {
    const from = location.state?.from;
    const target = from && STAFF_PREFIXES.some((p) => from.startsWith(p)) ? from : ROLE_HOME[user.role];
    navigate(target, { replace: true });
  };
  const [run, { loading, error }] = useAction((f) => signIn({ ...f, scope: 'staff' }), {
    onDone: (user) => { toast.success(`Signed in as ${ROLE_LABELS[user.role]}.`); finish(user); },
  });

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.email.trim()) errs.email = 'Enter your work email address.';
    if (!form.password) errs.password = 'Enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    run({ email: form.email.trim(), password: form.password });
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AuthLayout
      variant="staff"
      photo="doorOpen"
      eyebrow="Rentel Rexx team"
      headline="Operations, dispatch and chauffeur tools."
      copy="Drivers, support staff, dispatchers and administrators sign in here. Each role sees only the screens relevant to their work."
      points={['Drivers: today’s trips and step-by-step updates', 'Support: tickets, booking monitoring and feedback', 'Operations & admin: dispatch, fleet and settings']}
      topRight={<Link to="/signin"><User aria-hidden="true" /> Customer sign in</Link>}
    >
      <span className="staff-badge"><ShieldCheck aria-hidden="true" /> Employee access</span>
      <h1>Employee sign in</h1>
      <p className="auth-intro">There is no public employee signup — accounts are created by Rentel Rexx administrators.</p>

      {location.state?.expired && (
        <Notice tone="warn" className="mb-4">Your session has ended or the account is no longer active. Please sign in again.</Notice>
      )}

      <form className="auth-form" onSubmit={submit} noValidate>
        {error && <Notice tone="danger">{error}</Notice>}
        <Field label="Work email" required error={errors.email}>
          <Input type="email" autoComplete="username" value={form.email} onChange={set('email')} placeholder="name@rentelrexx…" autoFocus />
        </Field>
        <Field label="Password" required error={errors.password}>
          <PasswordInput autoComplete="current-password" value={form.password} onChange={set('password')} />
        </Field>
        <Button type="submit" variant="gold" size="lg" block loading={loading}>Sign in to staff portal</Button>
        <p className="xs mb-0" style={{ color: '#8c96aa' }}>Access problems? Contact your Rentel Rexx administrator. Role checks in this demo are interface-only and are not production security.</p>
      </form>

      <div className="auth-alt">
        <span>Are you a customer? <Link to="/signin">Customer sign in</Link></span>
      </div>

      <DemoAccounts roles={['driver', 'support', 'dispatcher', 'admin', 'superadmin']} onSignedIn={finish} />
    </AuthLayout>
  );
}
