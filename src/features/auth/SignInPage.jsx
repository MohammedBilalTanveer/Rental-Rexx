import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import { Button, Field, Input, Notice, useToast } from '../../components/ui';
import { useAction, useTitle } from '../../hooks/useData';
import { signIn } from '../../services/auth';
import { ROLE_HOME } from '../../data/constants';
import AuthLayout, { PasswordInput } from './AuthLayout';
import DemoAccounts from './DemoAccounts';

export default function SignInPage() {
  useTitle('Sign in');
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  const finish = (user) => navigate(location.state?.from || ROLE_HOME[user.role], { replace: true });
  const [run, { loading, error }] = useAction((f) => signIn({ ...f, scope: 'customer' }), {
    onDone: (user) => { toast.success(`Welcome back, ${user.name.split(' ')[0]}.`); finish(user); },
  });

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.email.trim()) errs.email = 'Enter your email address.';
    if (!form.password) errs.password = 'Enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    run({ email: form.email.trim(), password: form.password });
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AuthLayout
      photo="interior"
      eyebrow="My Rentel Rexx"
      headline="Your chauffeur journeys, in one calm place."
      copy="Sign in to follow your booking requests, see your assigned chauffeur and vehicle, and get help with any trip."
      points={['Track requests from submission to confirmation', 'See chauffeur and vehicle details once assigned', 'Rate completed trips and contact support']}
      topRight={<Link to="/staff/signin"><Briefcase aria-hidden="true" /> Employee sign in</Link>}
    >
      <p className="eyebrow mb-2">Customer account</p>
      <h1>Sign in</h1>
      <p className="auth-intro">Welcome back to Rentel Rexx. Use the email address you registered with.</p>

      {location.state?.expired && (
        <Notice tone="warn" className="mb-4">Your session has ended or the account is no longer active. Please sign in again.</Notice>
      )}
      {location.state?.from && !location.state?.expired && (
        <Notice tone="info" className="mb-4">Please sign in to continue.</Notice>
      )}

      <form className="auth-form" onSubmit={submit} noValidate>
        {error && <Notice tone="danger">{error}</Notice>}
        <Field label="Email address" required error={errors.email}>
          <Input type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoFocus />
        </Field>
        <Field label="Password" required error={errors.password}>
          <PasswordInput autoComplete="current-password" value={form.password} onChange={set('password')} />
        </Field>
        <Button type="submit" variant="primary" size="lg" block loading={loading}>Sign in</Button>
        <p className="xs muted mb-0">Forgotten your password? Please contact Rentel Rexx — password reset is not part of this demo.</p>
      </form>

      <div className="auth-alt">
        <span>New to Rentel Rexx? <Link to="/register">Create a customer account</Link></span>
        <span>Employee? <Link to="/staff/signin">Sign in here</Link></span>
        <span>Just need a ride? <Link to="/book">Request a booking without an account</Link></span>
      </div>

      <DemoAccounts roles={['customer']} onSignedIn={finish} />
    </AuthLayout>
  );
}
