// Customer-portal building blocks shared by the /account pages.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Car } from 'lucide-react';
import { Avatar, BookingStatusBadge, Button, Field, StarInput, Textarea, useToast } from '../../components/ui';
import { RouteLine } from '../../components/ops';
import { useAction, useCurrentUser, useDB } from '../../hooks/useData';
import { bookingsForCustomer } from '../../services/bookings';
import { submitRating } from '../../services/support';
import { vehicleName } from '../../services/fleet';
import { formatDate, formatTime, formatDateShort } from '../../utils/time';
import './customer.css';

export const UPCOMING = ['confirmed', 'driver_assigned', 'in_progress'];
export const PENDING = ['requested', 'under_review'];
export const CLOSED = ['cancelled', 'rejected'];

/** Bookings, ratings and lookups for the signed-in customer. */
export function useCustomerData() {
  const db = useDB();
  const user = useCurrentUser();
  return useMemo(() => {
    const bookings = user ? bookingsForCustomer(db, user.id) : [];
    const ratings = user ? db.ratings.filter((r) => r.customerId === user.id) : [];
    const ratedIds = new Set(ratings.map((r) => r.bookingId));
    return { db, user, bookings, ratings, ratedIds };
  }, [db, user]);
}

export const firstName = (name = '') => name.split(' ')[0] || name;

/** Chauffeur + vehicle summary for the customer (first name + phone only). */
export function ChauffeurBox({ booking: b }) {
  const db = useDB();
  const driver = db.employees.find((e) => e.id === b.driverId);
  const vehicle = db.vehicles.find((v) => v.id === b.vehicleId);
  if (!driver) {
    return (
      <div className="chauffeur-box">
        <Car size={20} aria-hidden="true" style={{ color: 'var(--gold-600)' }} />
        <span className="small muted flex-1">Your chauffeur and vehicle will appear here once Rentel Rexx assigns them.</span>
      </div>
    );
  }
  return (
    <div className="chauffeur-box">
      <Avatar name={driver.name} navy />
      <div className="flex-1">
        <span className="xs muted">Your chauffeur</span>
        <strong>{firstName(driver.name)}</strong>
        {vehicle && <span className="muted">{vehicleName(vehicle)} · <span className="mono">{vehicle.registration}</span></span>}
      </div>
      {driver.phone && (
        <Button size="sm" variant="outline" icon={Phone} href={`tel:${(driver.countryCode || '') + driver.phone.replace(/\s/g, '')}`}>
          {driver.countryCode} {driver.phone}
        </Button>
      )}
    </div>
  );
}

/** Index of the customer-facing progress step. */
export function customerStepIndex(b) {
  if (PENDING.includes(b.status)) return 0;
  if (b.status === 'confirmed') return 1;
  if (b.status === 'completed') return 5;
  if (b.status === 'in_progress' || ['picked_up', 'started'].includes(b.tripStatus)) return 4;
  if (['en_route', 'arrived'].includes(b.tripStatus)) return 3;
  if (b.status === 'driver_assigned') return 2;
  return 0;
}

export function CustomerStepper({ booking: b }) {
  const idx = customerStepIndex(b);
  const steps = ['Requested', 'Confirmed', 'Chauffeur assigned', b.tripStatus === 'arrived' ? 'Chauffeur arrived' : 'On the way', 'In progress', 'Completed'];
  return (
    <ol className="stepper" aria-label="Booking progress">
      {steps.map((s, i) => (
        <li key={s} className={i < idx ? 'done' : i === idx ? (b.status === 'completed' ? 'done' : 'current') : ''} aria-current={i === idx ? 'step' : undefined}>
          {s}
          {i < idx && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}

/** Compact list row for a booking (used in lists on dashboard and feedback pages). */
export function BookingRow({ booking: b, action }) {
  return (
    <div className="cx-row">
      <Link to={`/account/bookings/${b.id}`} className="cx-date">
        <strong>{formatDateShort(b.pickupAt)}</strong>
        {formatTime(b.pickupAt)}
        <span className="sr-only"> — view booking {b.reference}</span>
      </Link>
      <Link to={`/account/bookings/${b.id}`} className="bk-route" style={{ color: 'inherit' }}>
        <RouteLine booking={b} compact />
        <span className="xs muted mono">{b.reference}</span>
      </Link>
      <div className="cluster" style={{ justifyContent: 'flex-end' }}>
        <BookingStatusBadge value={b.status} customer />
        {action}
      </div>
    </div>
  );
}

/** Star rating + comment form for a completed, unrated trip. */
export function RateTripForm({ booking: b, onDone, compact }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [run, { loading, error }] = useAction(() => submitRating(b.id, { score, comment }, user), {
    success: 'Thank you — your rating has been submitted.', toast, onDone,
  });
  return (
    <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); run(); }}>
      <div>
        <span className="label" id={`rate-${b.id}`}>How was your trip{compact ? '' : ` on ${formatDate(b.pickupAt)}`}?</span>
        <StarInput value={score} onChange={setScore} label={`Rate trip ${b.reference}`} />
      </div>
      <Field label="Comments" optional error={error && score ? error : undefined}>
        <Textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Anything you would like Rentel Rexx to know?" maxLength={600} />
      </Field>
      <div><Button type="submit" variant="primary" size="sm" loading={loading} disabled={!score}>Submit rating</Button></div>
    </form>
  );
}
