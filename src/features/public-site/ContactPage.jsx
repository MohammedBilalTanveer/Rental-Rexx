import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, CheckCircle2, Send } from 'lucide-react';
import { Button, Field, Input, Textarea, Select, Notice } from '../../components/ui';
import { useDB, useTitle } from '../../hooks/useData';
import { submitContactMessage } from '../../services/support';
import { PageHero } from './shared';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };
const SUBJECTS = ['General enquiry', 'Booking question', 'Corporate account', 'Events & occasions', 'Feedback', 'Other'];

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email address.';
  if (f.phone.trim() && !/^\+?[0-9()\-\s]{6,20}$/.test(f.phone.trim())) e.phone = 'Use digits, spaces and an optional + prefix.';
  if (!f.message.trim()) e.message = 'Enter a message.';
  else if (f.message.trim().length < 10) e.message = 'Please add a little more detail (10+ characters).';
  return e;
}

export default function ContactPage() {
  useTitle('Contact');
  const db = useDB();
  const company = db.settings.company;
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(null);
  const formRef = useRef(null);
  const successRef = useRef(null);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const focusFirst = (errs) => {
    const first = ['name', 'email', 'phone', 'message'].find((k) => errs[k]);
    if (first) setTimeout(() => document.getElementById(`contact-${first}`)?.focus());
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'loading') return;
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) { focusFirst(errs); return; }
    setStatus('loading');
    setErrorMsg('');
    try {
      const m = await submitContactMessage({ ...form, subject: form.subject || 'General enquiry' });
      setSent(m);
      setStatus('done');
      setForm(EMPTY);
      setTimeout(() => successRef.current?.focus());
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      if (err.fieldErrors) { setErrors(err.fieldErrors); focusFirst(err.fieldErrors); }
    }
  };

  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to Rentel Rexx" intro="Questions about a booking, a corporate account or an upcoming event? Send a message and the team will be in touch." photoKey="melbourneTram" />
      <section className="pub-section">
        <div className="container pub-contact">
          <aside className="pub-contact-details" aria-labelledby="contact-details-title">
            <h2 id="contact-details-title">Contact details</h2>
            <p className="small muted">Placeholder details — to be confirmed by Rentel Rexx before launch.</p>
            <ul className="pub-contact-list">
              <li><Phone aria-hidden="true" /><div><span className="pub-contact-label">Phone</span>{company.phone}</div></li>
              <li><Mail aria-hidden="true" /><div><span className="pub-contact-label">Email</span>{company.email}</div></li>
              <li><MapPin aria-hidden="true" /><div><span className="pub-contact-label">Office</span>{company.address}</div></li>
              <li><Clock aria-hidden="true" /><div><span className="pub-contact-label">Hours</span>{company.hours}</div></li>
            </ul>
            <div className="pub-contact-book">
              <h3>Ready to travel?</h3>
              <p className="small">The quickest way to arrange a chauffeur is a booking request.</p>
              <Button variant="gold" to="/book">Book a Ride</Button>
            </div>
          </aside>

          <div className="pub-contact-form">
            {status === 'done' ? (
              <div className="pub-success" tabIndex={-1} ref={successRef} role="status">
                <CheckCircle2 aria-hidden="true" />
                <h2>Thank you{sent?.name ? `, ${sent.name.split(' ')[0]}` : ''} — message received</h2>
                <p>
                  In the live site, the Rentel Rexx team would reply to <strong>{sent?.email}</strong>. This is a frontend
                  demonstration: your message has been saved in this browser only and nothing has been sent to Rentel Rexx.
                </p>
                <div className="cluster">
                  <Button variant="outline" onClick={() => { setStatus('idle'); setSent(null); }}>Send another message</Button>
                  <Button variant="ghost" to="/faqs">Browse FAQs</Button>
                </div>
              </div>
            ) : (
              <form ref={formRef} onSubmit={submit} noValidate aria-labelledby="contact-form-title">
                <h2 id="contact-form-title">Send a message</h2>
                <p className="small muted">Fields marked * are required. For new trips, please use the <Link to="/book" className="pub-inline-link">booking form</Link>.</p>
                {status === 'error' && errorMsg && <Notice tone="danger" className="mb-4">{errorMsg}</Notice>}
                <div className="form-grid">
                  <Field label="Full name" required error={errors.name} id="contact-name">
                    <Input value={form.name} onChange={set('name')} autoComplete="name" />
                  </Field>
                  <Field label="Email" required error={errors.email} id="contact-email">
                    <Input type="email" value={form.email} onChange={set('email')} autoComplete="email" inputMode="email" />
                  </Field>
                  <Field label="Phone" optional error={errors.phone} id="contact-phone" hint="Include your country code if outside Australia.">
                    <Input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" />
                  </Field>
                  <Field label="Subject" optional id="contact-subject">
                    <Select value={form.subject} onChange={set('subject')} placeholder="Choose a topic" options={SUBJECTS.map((s) => ({ value: s, label: s }))} />
                  </Field>
                  <Field label="Message" required error={errors.message} id="contact-message" className="full">
                    <Textarea rows={6} value={form.message} onChange={set('message')} />
                  </Field>
                </div>
                <p className="xs muted mt-4">
                  Demo form — submissions are stored in this browser only and are not sent to Rentel Rexx. See the{' '}
                  <Link to="/privacy" className="pub-inline-link">sample privacy notice</Link>.
                </p>
                <div className="form-actions">
                  <Button type="submit" variant="primary" size="lg" loading={status === 'loading'} icon={Send}>
                    {status === 'loading' ? 'Sending…' : 'Send message'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
