import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Send, ShieldCheck } from 'lucide-react';
import { Button, Notice } from '../../components/ui';
import { useDB, useCurrentUser, useTitle } from '../../hooks/useData';
import { submitBooking } from '../../services/bookings';
import {
  STEP_LABELS, bookableVehicles, clearDraft, fieldId, firstErrorKey, initialState, saveDraft, stepOfField, toPayload, validateAll, validateStep,
} from './bookingModel';
import StepJourney from './StepJourney';
import StepVehicle from './StepVehicle';
import StepDetails from './StepDetails';
import StepReview from './StepReview';
import BookingSummary from './BookingSummary';
import './booking.css';

const STEP_INTROS = [
  'Where and when would you like to travel?',
  'Choose a vehicle and tell us who is travelling.',
  'How can Rentel Rexx reach you about this request?',
  'Check everything before you send your request.',
];

function Progress({ step, maxStep, onGo }) {
  return (
    <nav className="bk-progress" aria-label="Booking progress">
      <p className="bk-progress-mobile" aria-hidden="true">Step {step + 1} of {STEP_LABELS.length}</p>
      <ol>
        {STEP_LABELS.map((label, i) => {
          const done = i < step;
          const reachable = i <= maxStep && i !== step;
          const state = i === step ? 'is-current' : done ? 'is-done' : '';
          const inner = (
            <>
              <span className="bk-progress-dot" aria-hidden="true">{done ? <Check /> : i + 1}</span>
              <span className="bk-progress-label">{label}</span>
              <span className="sr-only">{i === step ? ' (current step)' : done ? ' (completed)' : ''}</span>
            </>
          );
          return (
            <li key={label} className={state} aria-current={i === step ? 'step' : undefined}>
              {reachable ? (
                <button type="button" onClick={() => onGo(i)}>{inner}</button>
              ) : (
                <span className="bk-progress-static">{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="bk-progress-bar" aria-hidden="true"><span style={{ width: `${((step + 1) / STEP_LABELS.length) * 100}%` }} /></div>
    </nav>
  );
}

export default function BookingPage() {
  useTitle('Book a Ride');
  const db = useDB();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const settings = db.settings;
  const vehicles = useMemo(() => bookableVehicles(db), [db]);

  const [init] = useState(() => initialState({ settings, vehicles, params, user }));
  const [form, setForm] = useState(init.form);
  const [step, setStep] = useState(init.step);
  const [maxStep, setMaxStep] = useState(init.maxStep);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const headingRef = useRef(null);
  const topRef = useRef(null);
  const focusKey = useRef(null);
  const stepMoved = useRef(false);
  const submitted = useRef(false);

  // Query params have been applied to the form — drop them so a refresh restores the draft instead.
  useEffect(() => {
    if (params.get('type') || params.get('vehicle') || params.get('date')) setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prefill when a customer signs in mid-flow (only if contact fields are still empty).
  useEffect(() => {
    if (user?.role === 'customer') {
      setForm((f) => (f.name || f.email ? f : { ...f, name: user.name, email: user.email, countryCode: user.countryCode || f.countryCode, phone: user.phone || '', contactMethod: user.contactMethod || f.contactMethod }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!submitted.current) saveDraft({ form, step, maxStep });
  }, [form, step, maxStep]);

  // Move focus: to the first invalid field after validation, or to the step heading after navigation.
  useEffect(() => {
    if (focusKey.current) {
      const key = focusKey.current;
      focusKey.current = null;
      const el = document.getElementById(fieldId(key));
      if (el) { el.focus({ preventScroll: true }); el.scrollIntoView?.({ block: 'center' }); }
    } else if (stepMoved.current) {
      stepMoved.current = false;
      const top = topRef.current;
      if (top) {
        const y = top.getBoundingClientRect().top + window.scrollY - 96;
        if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y) });
      }
      headingRef.current?.focus({ preventScroll: true });
    }
  });

  const clearErrors = (keys) => setErrors((e) => {
    if (!keys.some((k) => e[k])) return e;
    const n = { ...e };
    keys.forEach((k) => delete n[k]);
    return n;
  });

  const update = useCallback((key, value, alsoClear = []) => {
    setForm((f) => ({ ...f, [key]: value }));
    clearErrors([key, ...alsoClear]);
  }, []);
  const patch = useCallback((fn, clearKeys = []) => {
    setForm(fn);
    if (clearKeys.length) clearErrors(clearKeys);
  }, []);

  const ctx = { settings, vehicles };

  const goTo = (i) => {
    setErrors({});
    setSubmitError('');
    stepMoved.current = true;
    setStep(i);
  };

  const next = () => {
    const errs = validateStep(step, form, ctx);
    setErrors(errs);
    if (Object.keys(errs).length) { focusKey.current = firstErrorKey(errs); return; }
    const n = Math.min(step + 1, STEP_LABELS.length - 1);
    setMaxStep((m) => Math.max(m, n));
    goTo(n);
  };
  const back = () => goTo(Math.max(0, step - 1));

  const showErrorsOnStep = (errs) => {
    const key = firstErrorKey(errs);
    const target = key ? stepOfField(key) : 0;
    setErrors(errs);
    focusKey.current = key;
    stepMoved.current = false;
    setStep(target);
  };

  const submit = async () => {
    if (submitting) return;
    setSubmitError('');
    const errs = validateAll(form, ctx);
    if (Object.keys(errs).length) { showErrorsOnStep(errs); setSubmitError('Some details need attention before you can submit.'); return; }
    setSubmitting(true);
    try {
      const booking = await submitBooking(toPayload(form, settings), user?.role === 'customer' ? user : null);
      submitted.current = true;
      clearDraft();
      navigate(`/book/confirmation/${encodeURIComponent(booking.reference)}`);
    } catch (e) {
      setSubmitting(false);
      if (e.fieldErrors && Object.keys(e.fieldErrors).length) {
        showErrorsOnStep(e.fieldErrors);
        setSubmitError(e.message || 'Please review the highlighted fields.');
      } else {
        setSubmitError(e.message || 'We could not save your request. Please try again.');
      }
    }
  };

  const errorCount = Object.keys(errors).filter((k) => errors[k]).length;
  const stepProps = { db, form, errors, update, patch, settings, vehicles, user };

  return (
    <div className="bk-page">
      <section className="bk-hero">
        <div className="container">
          <p className="eyebrow">Book a Ride</p>
          <h1>Request your chauffeur</h1>
          <p>Four short steps. Rentel Rexx reviews every request and confirms the details — including the fare — with you.</p>
        </div>
      </section>

      <div className="container bk-layout" ref={topRef}>
        <BookingSummary db={db} form={form} settings={settings} vehicles={vehicles} />
        <div className="bk-main">
          <Progress step={step} maxStep={maxStep} onGo={goTo} />

          <form
            className="bk-card"
            noValidate
            onSubmit={(e) => { e.preventDefault(); if (step === 3) submit(); else next(); }}
            aria-labelledby="bk-step-title"
          >
            <header className="bk-step-head">
              <p className="bk-step-count">Step {step + 1} of {STEP_LABELS.length}</p>
              <h2 id="bk-step-title" tabIndex={-1} ref={headingRef}>{STEP_LABELS[step]}</h2>
              <p className="muted">{STEP_INTROS[step]}</p>
            </header>

            {errorCount > 0 && (
              <Notice tone="danger" className="mb-4">
                {submitError || `Please check ${errorCount === 1 ? 'the highlighted field' : `the ${errorCount} highlighted fields`} below.`}
              </Notice>
            )}
            {submitError && errorCount === 0 && <Notice tone="danger" className="mb-4">{submitError}</Notice>}

            {step === 0 && <StepJourney {...stepProps} />}
            {step === 1 && <StepVehicle {...stepProps} />}
            {step === 2 && <StepDetails {...stepProps} />}
            {step === 3 && <StepReview {...stepProps} onEdit={goTo} />}

            <div className="bk-actions">
              {step > 0 ? (
                <Button variant="ghost" size="lg" icon={ArrowLeft} onClick={back} disabled={submitting}>Back</Button>
              ) : <span />}
              {step < 3 ? (
                <Button type="submit" variant="primary" size="lg" iconRight={ArrowRight}>
                  Continue<span className="bk-hide-sm">&nbsp;to {STEP_LABELS[step + 1].toLowerCase()}</span>
                </Button>
              ) : (
                <Button type="submit" variant="gold" size="lg" icon={Send} loading={submitting} disabled={submitting}>
                  {submitting ? 'Sending request…' : 'Send booking request'}
                </Button>
              )}
            </div>
            <p className="bk-reassure"><ShieldCheck aria-hidden="true" /> No payment is taken online. Demo — requests are saved in this browser only.</p>
          </form>
        </div>
      </div>
    </div>
  );
}
