import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserRound, X, Send } from 'lucide-react';
import {
  PageHeader, Panel, Button, Field, Input, Select, Textarea, Notice, DemoNotice, Avatar, Badge, AccountStatusBadge, useToast,
} from '../../components/ui';
import { usePortalBase } from '../../components/ops';
import { useDB, useCurrentUser, useTitle } from '../../hooks/useData';
import { submitBooking, addBookingNote, validateBookingRequest } from '../../services/bookings';
import { hasPermission } from '../../services/settings';
import { actorOf } from '../../services/core';
import { COUNTRY_CODES, CONTACT_METHODS } from '../../data/constants';
import { fromInputs, toDateInput } from '../../utils/time';
import { phoneOf } from './core/shared';
import './core/admin-core.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CHANNELS = { phone: 'Phone call', email: 'Email', in_person: 'In person', other: 'Other' };

const initialForm = (settings) => ({
  type: settings.bookingTypes.find((t) => t.enabled)?.id || 'one_way',
  pickupAddress: '',
  pickupInstructions: '',
  dropoffAddress: '',
  pickupDate: '',
  pickupTime: '',
  returnDate: '',
  returnTime: '',
  hours: String(settings.hourlyLimits?.min || 2),
  direction: 'pickup',
  airportId: settings.airports[0]?.id || '',
  terminal: '',
  flightNumber: '',
  vehicleCategory: settings.vehicleCategories[0]?.id || '',
  passengers: '1',
  luggageStandard: '1',
  luggageLarge: '0',
  childSeats: '0',
  accessibility: '',
  specialRequests: '',
  channel: 'phone',
  staffNote: '',
});

export default function AdminNewBooking() {
  useTitle('New booking');
  const db = useDB();
  const user = useCurrentUser();
  const base = usePortalBase();
  const navigate = useNavigate();
  const toast = useToast();
  const { settings } = db;
  const [mode, setMode] = useState('existing');
  const [search, setSearch] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [guest, setGuest] = useState({ name: '', email: '', countryCode: '+61', phone: '', contactMethod: 'phone' });
  const [f, setF] = useState(() => initialForm(settings));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const topRef = useRef(null);
  const canManage = hasPermission(db, user, 'bookings.manage');

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setG = (k) => (e) => setGuest((x) => ({ ...x, [k]: e.target.value }));
  const enabledTypes = settings.bookingTypes.filter((t) => t.enabled);
  const airport = settings.airports.find((a) => a.id === f.airportId);
  const customer = db.customers.find((c) => c.id === customerId);

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = db.customers.filter((c) => c.status !== 'deactivated' || c.id === customerId);
    if (!q) return list.slice(0, 6);
    return list.filter((c) => [c.name, c.email, c.phone, c.company].join(' ').toLowerCase().includes(q)).slice(0, 8);
  }, [db.customers, search, customerId]);

  const onAirport = (k) => (e) => {
    const v = e.target.value;
    setF((x) => {
      const next = { ...x, [k]: v };
      if (k === 'airportId') next.terminal = '';
      return next;
    });
  };

  const validateLocal = () => {
    const e = {};
    if (mode === 'existing') {
      if (!customer) e.customer = 'Choose a customer, or switch to guest details.';
    } else {
      if (!guest.name.trim()) e.guestName = 'Enter the customer’s name.';
      if (!guest.email.trim() && !guest.phone.trim()) e.guestEmail = 'Enter an email or phone number so the team can confirm the booking.';
      else if (guest.email.trim() && !EMAIL_RE.test(guest.email.trim())) e.guestEmail = 'Enter a valid email.';
      if (guest.phone && !/^[\d\s()+-]{6,}$/.test(guest.phone)) e.guestPhone = 'Enter a valid phone number.';
    }
    const p = Number(f.passengers);
    if (!Number.isInteger(p) || p < 1 || p > 20) e.passengers = 'Enter between 1 and 20 passengers.';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setFormError('');
    const local = validateLocal();
    const snapshot = mode === 'existing' && customer
      ? { name: customer.name, email: customer.email, countryCode: customer.countryCode, phone: customer.phone, contactMethod: customer.contactMethod }
      : { ...guest, name: guest.name.trim(), email: guest.email.trim(), phone: guest.phone.trim() };
    const form = {
      source: 'admin',
      customer: snapshot,
      type: f.type,
      pickup: { address: f.pickupAddress, instructions: f.pickupInstructions.trim() },
      dropoff: { address: f.type === 'hourly' ? f.dropoffAddress.trim() : f.dropoffAddress },
      pickupAt: fromInputs(f.pickupDate, f.pickupTime),
      returnAt: f.type === 'return' ? fromInputs(f.returnDate, f.returnTime) : null,
      hours: f.type === 'hourly' ? f.hours : null,
      airport: f.type === 'airport' ? { direction: f.direction, airportId: f.airportId, terminal: f.terminal, flightNumber: f.flightNumber.trim() } : null,
      vehicleCategory: f.vehicleCategory,
      passengers: Number(f.passengers) || 1,
      luggage: { standard: Number(f.luggageStandard) || 0, large: Number(f.luggageLarge) || 0 },
      childSeats: { count: Number(f.childSeats) || 0, notes: '' },
      accessibility: f.accessibility.trim(),
      specialRequests: f.specialRequests.trim(),
    };
    const all = { ...validateBookingRequest(form, settings), ...local };
    if (Object.keys(all).length) {
      setErrors(all);
      setFormError('Please review the highlighted fields.');
      topRef.current?.focus();
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      // Existing customer: pass their record so the booking links to the account. Guests are matched by email.
      const booking = await submitBooking(form, mode === 'existing' ? customer : null);
      const note = `Created by ${user.name} from a ${CHANNELS[f.channel].toLowerCase()} request.${f.staffNote.trim() ? ` ${f.staffNote.trim()}` : ''}`;
      await addBookingNote(booking.id, note, actorOf(user)).catch(() => {});
      toast.success(`Booking ${booking.reference} created`);
      navigate(`${base}/bookings/${booking.id}`);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message || 'Something went wrong.');
      toast.error(err.message || 'Could not create the booking.');
      topRef.current?.focus();
      setLoading(false);
    }
  };

  if (!canManage) {
    return (
      <div>
        <PageHeader title="New booking" breadcrumb={[{ label: 'Bookings', to: `${base}/bookings` }, { label: 'New' }]} />
        <Notice tone="warn">Your role does not include permission to create bookings.</Notice>
      </div>
    );
  }

  const minDate = toDateInput(Date.now());

  return (
    <div>
      <PageHeader
        title="New booking"
        subtitle="Record a booking request received by phone, email or in person. It enters the queue as Requested."
        breadcrumb={[{ label: 'Bookings', to: `${base}/bookings` }, { label: 'New booking' }]}
      />
      <div ref={topRef} tabIndex={-1} className="stack" style={{ marginBottom: 'var(--sp-5)', outline: 'none' }}>
        <DemoNotice>Demo — the booking is stored in this browser only. No message is sent to the customer.</DemoNotice>
        {formError && <Notice tone="danger" title="Booking not created.">{formError}</Notice>}
      </div>

      <form noValidate onSubmit={submit}>
        <div className="split">
          <Panel title="Booking request" as="div">
            <section className="ac-form-section" aria-labelledby="nb-cust">
              <h3 id="nb-cust"><span className="ac-step" aria-hidden="true">1</span> Customer</h3>
              <div className="segmented mb-4" role="radiogroup" aria-label="Customer type">
                <label><input type="radio" name="mode" value="existing" checked={mode === 'existing'} onChange={() => setMode('existing')} /> Existing customer</label>
                <label><input type="radio" name="mode" value="guest" checked={mode === 'guest'} onChange={() => setMode('guest')} /> Guest details</label>
              </div>
              {mode === 'existing' ? (
                customer ? (
                  <div className="ac-selected">
                    <Avatar name={customer.name} />
                    <div className="flex-1">
                      <div className="strong">{customer.name}</div>
                      <div className="xs muted">{customer.email}{phoneOf(customer) ? ` · ${phoneOf(customer)}` : ''} · prefers {CONTACT_METHODS[customer.contactMethod]?.toLowerCase()}</div>
                    </div>
                    {customer.flagged && <Badge tone="danger">Flagged</Badge>}
                    {customer.status !== 'active' && <AccountStatusBadge value={customer.status} />}
                    <Button size="sm" variant="ghost" icon={X} onClick={() => setCustomerId('')}>Change</Button>
                  </div>
                ) : (
                  <div className="stack-sm">
                    <Field label="Find customer" error={errors.customer} hint="Search by name, email, phone or company.">
                      <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. Olivia or @example.com" autoComplete="off" />
                    </Field>
                    {matches.length ? (
                      <div className="ac-picker" role="group" aria-label="Matching customers">
                        {matches.map((c) => (
                          <button key={c.id} type="button" aria-pressed={customerId === c.id} onClick={() => setCustomerId(c.id)}>
                            <Avatar name={c.name} />
                            <span className="flex-1">
                              <span className="strong small" style={{ display: 'block' }}>{c.name}</span>
                              <span className="xs muted truncate" style={{ display: 'block' }}>{c.email}{c.phone ? ` · ${phoneOf(c)}` : ''}</span>
                            </span>
                            {c.status !== 'active' && <AccountStatusBadge value={c.status} />}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="small muted mb-0 row" style={{ gap: 6 }}><Search size={14} aria-hidden="true" /> No customers match. <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode('guest')}>Enter guest details</button></p>
                    )}
                  </div>
                )
              ) : (
                <div className="form-grid">
                  <Field label="Name" required error={errors.guestName}>
                    <Input value={guest.name} onChange={setG('name')} autoComplete="off" />
                  </Field>
                  <Field label="Email" error={errors.guestEmail} hint="Email or phone is required. A matching account is linked automatically.">
                    <Input type="email" value={guest.email} onChange={setG('email')} autoComplete="off" />
                  </Field>
                  <Field label="Country code">
                    <Select value={guest.countryCode} onChange={setG('countryCode')} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.label }))} />
                  </Field>
                  <Field label="Phone" error={errors.guestPhone}>
                    <Input type="tel" inputMode="tel" value={guest.phone} onChange={setG('phone')} />
                  </Field>
                  <Field label="Preferred contact method">
                    <Select value={guest.contactMethod} onChange={setG('contactMethod')} options={CONTACT_METHODS} />
                  </Field>
                </div>
              )}
            </section>

            <section className="ac-form-section" aria-labelledby="nb-journey">
              <h3 id="nb-journey"><span className="ac-step" aria-hidden="true">2</span> Journey</h3>
              <div className="form-grid">
                <Field label="Booking type" required error={errors.type} className="full">
                  <Select value={f.type} onChange={set('type')} options={enabledTypes.map((t) => ({ value: t.id, label: t.label }))} />
                </Field>
                {f.type === 'airport' && (
                  <>
                    <Field label="Direction" required>
                      <Select value={f.direction} onChange={set('direction')} options={{ pickup: 'Airport pickup (arrival)', dropoff: 'Airport drop-off (departure)' }} />
                    </Field>
                    <Field label="Airport" required error={errors.airport}>
                      <Select value={f.airportId} onChange={onAirport('airportId')} placeholder="Choose airport" options={settings.airports.map((a) => ({ value: a.id, label: a.label }))} />
                    </Field>
                    <Field label="Terminal" required error={errors.terminal}>
                      <Select value={f.terminal} onChange={set('terminal')} placeholder="Choose terminal" options={(airport?.terminals || []).map((t) => ({ value: t, label: t }))} />
                    </Field>
                    <Field label="Flight number" required={f.direction === 'pickup'} optional={f.direction !== 'pickup'} error={errors.flightNumber} hint="e.g. QF 401">
                      <Input value={f.flightNumber} onChange={set('flightNumber')} autoComplete="off" style={{ textTransform: 'uppercase' }} />
                    </Field>
                  </>
                )}
                <Field label="Pickup address" required error={errors.pickupAddress} className="full"
                  hint={f.type === 'airport' && f.direction === 'pickup' ? `e.g. ${airport?.label || 'airport'} — terminal meeting point` : undefined}>
                  <Input value={f.pickupAddress} onChange={set('pickupAddress')} autoComplete="off" />
                </Field>
                <Field label="Pickup instructions" optional className="full">
                  <Input value={f.pickupInstructions} onChange={set('pickupInstructions')} placeholder="e.g. Hotel lobby, main entrance" />
                </Field>
                <Field label={f.type === 'hourly' ? 'Final drop-off address' : 'Drop-off address'} required={f.type !== 'hourly'} optional={f.type === 'hourly'} error={errors.dropoffAddress} className="full"
                  hint={f.type === 'airport' && f.direction === 'dropoff' ? `e.g. ${airport?.label || 'airport'}` : undefined}>
                  <Input value={f.dropoffAddress} onChange={set('dropoffAddress')} autoComplete="off" />
                </Field>
                <Field label="Pickup date" required error={errors.pickupDate}
                  hint={`Melbourne time. Minimum notice ${settings.minimumNoticeHours || 0} h.`}>
                  <Input type="date" value={f.pickupDate} min={minDate} onChange={set('pickupDate')} />
                </Field>
                <Field label="Pickup time" required>
                  <Input type="time" value={f.pickupTime} step={300} onChange={set('pickupTime')} />
                </Field>
                {f.type === 'return' && (
                  <>
                    <Field label="Return date" required error={errors.returnDate}>
                      <Input type="date" value={f.returnDate} min={f.pickupDate || minDate} onChange={set('returnDate')} />
                    </Field>
                    <Field label="Return time" required hint="Melbourne time">
                      <Input type="time" value={f.returnTime} step={300} onChange={set('returnTime')} />
                    </Field>
                  </>
                )}
                {f.type === 'hourly' && (
                  <Field label="Hours" required error={errors.hours} hint={`Between ${settings.hourlyLimits.min} and ${settings.hourlyLimits.max} hours.`}>
                    <Input type="number" min={settings.hourlyLimits.min} max={settings.hourlyLimits.max} value={f.hours} onChange={set('hours')} />
                  </Field>
                )}
              </div>
            </section>

            <section className="ac-form-section" aria-labelledby="nb-pax">
              <h3 id="nb-pax"><span className="ac-step" aria-hidden="true">3</span> Vehicle & passengers</h3>
              <div className="form-grid">
                <Field label="Vehicle category" required className="full">
                  <Select value={f.vehicleCategory} onChange={set('vehicleCategory')} options={settings.vehicleCategories.map((c) => ({ value: c.id, label: c.label }))} />
                </Field>
                <Field label="Passengers" required error={errors.passengers}>
                  <Input type="number" min={1} max={20} value={f.passengers} onChange={set('passengers')} />
                </Field>
                <Field label="Child seats" optional>
                  <Input type="number" min={0} max={4} value={f.childSeats} onChange={set('childSeats')} />
                </Field>
                <Field label="Standard bags">
                  <Input type="number" min={0} value={f.luggageStandard} onChange={set('luggageStandard')} />
                </Field>
                <Field label="Large bags">
                  <Input type="number" min={0} value={f.luggageLarge} onChange={set('luggageLarge')} />
                </Field>
                <Field label="Accessibility needs" optional className="full">
                  <Input value={f.accessibility} onChange={set('accessibility')} />
                </Field>
                <Field label="Special requests" optional className="full">
                  <Textarea rows={3} value={f.specialRequests} onChange={set('specialRequests')} />
                </Field>
              </div>
            </section>
          </Panel>

          <aside className="stack-lg" style={{ minWidth: 0 }}>
            <Panel title="Request details" as="div">
              <div className="stack">
                <Field label="Received via">
                  <Select value={f.channel} onChange={set('channel')} options={CHANNELS} />
                </Field>
                <Field label="Internal note" optional hint="Saved as an internal note on the booking.">
                  <Textarea rows={3} value={f.staffNote} onChange={set('staffNote')} placeholder="e.g. Customer called from the office line" />
                </Field>
              </div>
            </Panel>
            <Panel as="div">
              <div className="stack">
                <div className="row small"><UserRound size={16} aria-hidden="true" /> Recorded as created by <strong>{user?.name}</strong></div>
                <p className="xs muted mb-0">
                  New staff bookings start as <strong>Requested</strong>. Confirm and assign a driver from the booking page. Pricing is confirmed by Rentel Rexx separately.
                </p>
                <Button type="submit" variant="primary" icon={Send} loading={loading} block>Create booking</Button>
                <Button variant="ghost" to={`${base}/bookings`} block>Cancel</Button>
              </div>
            </Panel>
          </aside>
        </div>
      </form>
    </div>
  );
}
