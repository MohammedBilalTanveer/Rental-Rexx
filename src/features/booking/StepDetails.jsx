import { Link } from 'react-router-dom';
import { UserRound, LogIn } from 'lucide-react';
import { Field, Input, Textarea } from '../../components/ui';
import { CONTACT_METHODS } from '../../data/constants';
import { ChoiceGroup, ConsentCheck, PhoneInput } from './controls';
import { fieldId } from './bookingModel';

export default function StepDetails({ form, errors, update, settings, user }) {
  const isCustomer = user?.role === 'customer';
  return (
    <div className="bk-step-body">
      {isCustomer ? (
        <div className="bk-account-note">
          <UserRound aria-hidden="true" />
          <div>
            Booking as <strong>{user.name}</strong> <span className="muted">({user.email})</span>. This request will appear in your
            account. Your details below are prefilled — edit them if needed for this trip.
          </div>
        </div>
      ) : (
        <div className="bk-account-note">
          <LogIn aria-hidden="true" />
          <div>
            Have an account? <Link to="/signin" state={{ from: '/book' }} className="bk-link">Sign in</Link> to track this
            request — your entries are kept. Or simply continue as a guest.
          </div>
        </div>
      )}

      <div className="form-grid">
        <Field label="Full name" required error={errors.name} id={fieldId('name')}>
          <Input value={form.name} onChange={(e) => update('name', e.target.value)} autoComplete="name" maxLength={120} />
        </Field>
        <Field label="Email" required error={errors.email} id={fieldId('email')} hint="Your booking reference and updates are sent here.">
          <Input type="email" inputMode="email" value={form.email} onChange={(e) => update('email', e.target.value)} autoComplete="email" maxLength={160} />
        </Field>
        <Field label="Mobile number" required error={errors.phone} id={fieldId('phone')} hint="Choose your country calling code, then enter your number." className="full">
          <PhoneInput value={form.phone} onChange={(v) => update('phone', v)} countryCode={form.countryCode} onCountryChange={(v) => update('countryCode', v)} />
        </Field>
      </div>

      {settings.extras?.preferredContact && (
        <ChoiceGroup
          idBase="bk-contactMethod"
          legend="Preferred contact method"
          name="bk-contact"
          value={form.contactMethod}
          onChange={(v) => update('contactMethod', v)}
          options={Object.entries(CONTACT_METHODS).map(([value, label]) => ({ value, label }))}
        />
      )}

      <Field label="Additional notes" optional id="bk-notes" hint="Anything about you or your party the team should know.">
        <Textarea rows={3} value={form.notes} onChange={(e) => update('notes', e.target.value)} maxLength={1000} />
      </Field>

      <div className="bk-consents">
        <ConsentCheck id={fieldId('privacy')} checked={form.privacy} onChange={(v) => update('privacy', v)} error={errors.privacy}>
          I have read the{' '}
          <a href="/privacy" target="_blank" rel="noopener noreferrer" className="bk-link">privacy notice<span className="sr-only"> (opens in a new tab)</span></a>{' '}
          and consent to Rentel Rexx using my details to manage this request.
        </ConsentCheck>
        <ConsentCheck id={fieldId('terms')} checked={form.terms} onChange={(v) => update('terms', v)} error={errors.terms}>
          I acknowledge the{' '}
          <a href="/terms" target="_blank" rel="noopener noreferrer" className="bk-link">booking terms<span className="sr-only"> (opens in a new tab)</span></a>{' '}
          and understand this is a request, confirmed later by Rentel Rexx.
        </ConsentCheck>
      </div>
    </div>
  );
}
