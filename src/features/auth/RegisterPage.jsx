import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, MessageSquareLock, RefreshCw, Lock } from 'lucide-react';
import { Button, Field, Input, Select, Checkbox, Notice, useToast } from '../../components/ui';
import { useAction, useDB, useTitle } from '../../hooks/useData';
import { startRegistration, completeRegistration } from '../../services/auth';
import { COUNTRY_CODES, CONTACT_METHODS } from '../../data/constants';
import AuthLayout, { PasswordInput } from './AuthLayout';

const EMPTY = { name: '', email: '', countryCode: '+61', phone: '', contactMethod: 'email', password: '', confirm: '', consent: false };

export default function RegisterPage() {
  useTitle('Create an account');
  const db = useDB();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [localErrors, setLocalErrors] = useState({});
  const [step, setStep] = useState(1);
  const [demoCode, setDemoCode] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');

  const [start, startState] = useAction((f) => startRegistration(f), {
    onDone: (res) => { setDemoCode(res.demoCode); setCode(''); setStep(2); },
  });
  const [resend, resendState] = useAction((f) => startRegistration(f), {
    onDone: (res) => { setDemoCode(res.demoCode); setCode(''); setCodeError(''); toast.info('A new demo code has been generated.'); },
  });
  const [complete, completeState] = useAction((c) => completeRegistration(form, c, demoCode), {
    onDone: (user) => { toast.success(`Welcome to Rentel Rexx, ${user.name.split(' ')[0]}.`); navigate('/account', { replace: true }); },
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const errors = { ...startState.fieldErrors, ...localErrors };

  const submitDetails = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Enter your full name.';
    if (!form.email.trim()) errs.email = 'Enter your email address.';
    if (!form.phone.trim()) errs.phone = 'Enter your mobile number.';
    if (form.password.length < 8) errs.password = 'Use at least 8 characters.';
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.';
    if (!form.consent) errs.consent = 'Please confirm you have read the privacy notice.';
    setLocalErrors(errs);
    if (Object.keys(errs).length) return;
    start(form);
  };

  const submitCode = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) { setCodeError('Enter the 6-digit code.'); return; }
    setCodeError('');
    complete(code.trim());
  };

  const layoutProps = {
    photo: 'doorOpen',
    eyebrow: 'Join Rentel Rexx',
    headline: 'Chauffeur travel across Melbourne, arranged with care.',
    copy: 'Create a customer account to request bookings faster and follow each one from request to completed trip.',
    points: ['Saved contact details for future requests', 'Booking status and chauffeur details in one place', 'Support requests linked to your trips'],
    topRight: <Link to="/staff/signin"><Briefcase aria-hidden="true" /> Employee sign in</Link>,
  };

  if (!db.settings.publicRegistration) {
    return (
      <AuthLayout {...layoutProps}>
        <p className="eyebrow mb-2">Customer account</p>
        <h1>Registration is closed</h1>
        <Notice tone="info" icon={Lock}>
          Online registration is currently closed. You can still request a booking as a guest, or contact Rentel Rexx
          {db.settings.company?.email ? <> at <strong>{db.settings.company.email}</strong></> : null}.
        </Notice>
        <div className="cluster mt-6">
          <Button variant="primary" to="/book">Request a booking</Button>
          <Button variant="outline" to="/signin">Sign in</Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout {...layoutProps}>
      <p className="eyebrow mb-2">Customer account</p>
      <h1>{step === 1 ? 'Create your account' : 'Verify your mobile'}</h1>
      <div className="steps-mini" aria-label="Registration progress">
        <span data-n="1" className={step > 1 ? 'done' : ''} aria-current={step === 1 ? 'step' : undefined}>Your details</span>
        <span className="sep" aria-hidden="true" />
        <span data-n="2" aria-current={step === 2 ? 'step' : undefined}>Verification</span>
      </div>

      {step === 1 && (
        <>
          <p className="auth-intro">It takes a minute. Your details are used only to manage your bookings.</p>
          <form className="auth-form" onSubmit={submitDetails} noValidate>
            {startState.error && <Notice tone="danger">{startState.error}</Notice>}
            <Field label="Full name" required error={errors.name}>
              <Input autoComplete="name" value={form.name} onChange={set('name')} autoFocus />
            </Field>
            <Field label="Email address" required error={errors.email}>
              <Input type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
            </Field>
            <div className="form-grid" style={{ gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.3fr)' }}>
              <Field label="Country code" required>
                <Select value={form.countryCode} onChange={set('countryCode')} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.label }))} />
              </Field>
              <Field label="Mobile number" required error={errors.phone} hint="Used to verify your account">
                <Input type="tel" autoComplete="tel-national" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="412 345 678" />
              </Field>
            </div>
            <Field label="Preferred contact method" required>
              <Select value={form.contactMethod} onChange={set('contactMethod')} options={CONTACT_METHODS} />
            </Field>
            <Field label="Password" required error={errors.password} hint="At least 8 characters">
              <PasswordInput autoComplete="new-password" value={form.password} onChange={set('password')} />
            </Field>
            <Field label="Confirm password" required error={errors.confirm}>
              <PasswordInput autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
            </Field>
            <div className="stack-sm">
              <Checkbox
                checked={form.consent}
                onChange={set('consent')}
                aria-invalid={errors.consent ? 'true' : undefined}
                label={<>I have read the <Link to="/privacy" target="_blank" style={{ textDecoration: 'underline' }}>privacy notice</Link> and agree to Rentel Rexx storing my details to manage bookings.</>}
              />
              {errors.consent && <span className="field-error" role="alert">{errors.consent}</span>}
            </div>
            <Button type="submit" variant="primary" size="lg" block loading={startState.loading}>Continue</Button>
          </form>
          <div className="auth-alt">
            <span>Already have an account? <Link to="/signin">Sign in</Link></span>
            <span>Employees don’t register here — <Link to="/staff/signin">employee sign in</Link>.</span>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <p className="auth-intro">
            We would normally send a 6-digit code to <strong>{form.countryCode} {form.phone}</strong>. In this demonstration the code is shown below instead.
          </p>
          <div className="otp-demo" role="status" aria-live="polite">
            <div>
              <div className="label-sm">Demo code (no SMS or email is actually sent)</div>
              <div className="code" aria-label={`Demo code ${demoCode.split('').join(' ')}`}>{demoCode}</div>
            </div>
            <MessageSquareLock size={28} aria-hidden="true" style={{ color: 'var(--gold-700)' }} />
          </div>
          <form className="auth-form mt-6" onSubmit={submitCode} noValidate>
            {completeState.error && <Notice tone="danger">{completeState.error}</Notice>}
            <Field label="Verification code" required error={codeError}>
              <Input
                className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} autoFocus
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="••••••"
              />
            </Field>
            <Button type="submit" variant="primary" size="lg" block loading={completeState.loading}>Verify and create account</Button>
            <div className="row-between">
              <Button variant="ghost" size="sm" onClick={() => { setStep(1); setCode(''); setCodeError(''); }}>Edit details</Button>
              <Button variant="ghost" size="sm" icon={RefreshCw} loading={resendState.loading} onClick={() => resend(form)}>Resend code</Button>
            </div>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
