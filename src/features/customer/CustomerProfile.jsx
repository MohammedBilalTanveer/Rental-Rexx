import { useEffect, useState } from 'react';
import { PageHeader, Panel, Field, Input, Select, Button, KV, Notice, Avatar, AccountStatusBadge, useToast } from '../../components/ui';
import { useAction, useCurrentUser, useTitle } from '../../hooks/useData';
import { updateOwnProfile, changeOwnPassword } from '../../services/people';
import { COUNTRY_CODES, CONTACT_METHODS } from '../../data/constants';
import { formatLongDate } from '../../utils/time';
import { PasswordField } from './PasswordField';
import './customer.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const pick = (u) => ({ name: u?.name || '', email: u?.email || '', countryCode: u?.countryCode || '+61', phone: u?.phone || '', contactMethod: u?.contactMethod || 'email' });

export default function CustomerProfile() {
  useTitle('Profile');
  const user = useCurrentUser();
  const toast = useToast();
  const [form, setForm] = useState(() => pick(user));
  const [errs, setErrs] = useState({});
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErrs, setPwErrs] = useState({});

  // Keep the form in sync if the record changes elsewhere (e.g. demo reset), unless the user is editing.
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (!dirty) setForm(pick(user)); }, [user, dirty]);

  const [save, saveState] = useAction(() => updateOwnProfile(user, form), { toast, success: 'Profile updated.', onDone: () => setDirty(false) });
  const [savePw, pwState] = useAction(() => changeOwnPassword(user, { current: pw.current, next: pw.next }), {
    toast, success: 'Password changed.', onDone: () => setPw({ current: '', next: '', confirm: '' }),
  });

  if (!user) return null;
  const set = (k) => (e) => { setDirty(true); setForm((f) => ({ ...f, [k]: e.target.value })); };
  const fe = { ...saveState.fieldErrors, ...errs };
  const pfe = { ...pwState.fieldErrors, ...pwErrs };

  const submit = (e) => {
    e.preventDefault();
    const x = {};
    if (!form.name.trim()) x.name = 'Enter your name.';
    if (!EMAIL_RE.test(form.email.trim())) x.email = 'Enter a valid email.';
    if (!form.phone.trim()) x.phone = 'Enter a phone number.';
    else if (!/^[\d\s()+-]{6,}$/.test(form.phone)) x.phone = 'Enter a valid phone number.';
    setErrs(x);
    if (!Object.keys(x).length) save();
  };
  const submitPw = (e) => {
    e.preventDefault();
    const x = {};
    if (!pw.current) x.current = 'Enter your current password.';
    if (pw.next.length < 8) x.next = 'Use at least 8 characters.';
    if (pw.next !== pw.confirm) x.confirm = 'Passwords do not match.';
    setPwErrs(x);
    if (!Object.keys(x).length) savePw();
  };

  return (
    <div className="stack-lg">
      <PageHeader title="Profile" subtitle="Your contact details are used by Rentel Rexx to confirm and manage your bookings." />
      <Notice tone="gold">Demo: your profile is stored only in this browser. Nothing is sent to Rentel Rexx.</Notice>
      <div className="split">
        <div className="stack-lg">
          <Panel title="Personal details">
            <form className="form-grid" onSubmit={submit} noValidate>
              <Field label="Full name" required error={fe.name} className="full">
                <Input autoComplete="name" value={form.name} onChange={set('name')} />
              </Field>
              <Field label="Email address" required error={fe.email} className="full">
                <Input type="email" autoComplete="email" value={form.email} onChange={set('email')} />
              </Field>
              <Field label="Country code" required>
                <Select value={form.countryCode} onChange={set('countryCode')} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.label }))} />
              </Field>
              <Field label="Mobile number" required error={fe.phone}>
                <Input type="tel" autoComplete="tel-national" value={form.phone} onChange={set('phone')} />
              </Field>
              <Field label="Preferred contact method" required className="full">
                <Select value={form.contactMethod} onChange={set('contactMethod')} options={CONTACT_METHODS} />
              </Field>
              <div className="form-actions full">
                {dirty && <Button variant="ghost" onClick={() => { setDirty(false); setErrs({}); saveState.reset(); }}>Discard changes</Button>}
                <Button type="submit" variant="primary" loading={saveState.loading} disabled={!dirty}>Save changes</Button>
              </div>
            </form>
          </Panel>

          <Panel title="Change password">
            <form className="form-grid" onSubmit={submitPw} noValidate>
              <PasswordField label="Current password" autoComplete="current-password" className="full" error={pfe.current} value={pw.current} onChange={(v) => setPw((p) => ({ ...p, current: v }))} />
              <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters" error={pfe.next} value={pw.next} onChange={(v) => setPw((p) => ({ ...p, next: v }))} />
              <PasswordField label="Confirm new password" autoComplete="new-password" error={pfe.confirm} value={pw.confirm} onChange={(v) => setPw((p) => ({ ...p, confirm: v }))} />
              <div className="form-actions full">
                <Button type="submit" variant="primary" loading={pwState.loading}>Update password</Button>
              </div>
            </form>
          </Panel>
        </div>

        <Panel title="Account">
          <div className="row mb-4">
            <Avatar name={user.name} size="lg" />
            <div>
              <strong>{user.name}</strong>
              <div className="small muted">{user.email}</div>
            </div>
          </div>
          <KV items={[
            ['Account type', 'Customer'],
            ['Status', <AccountStatusBadge key="s" value={user.status} />],
            ['Verified', user.verified ? 'Mobile verified (demo)' : 'Not verified'],
            ['Member since', formatLongDate(user.createdAt)],
            user.company && ['Company', user.company],
          ]} />
          <p className="xs muted mt-4 mb-0">To close your account, please contact Rentel Rexx support.</p>
        </Panel>
      </div>
    </div>
  );
}
