// Driver-portal building blocks shared by the /driver pages.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Users } from 'lucide-react';
import { Button, ConfirmDialog, TripStatusBadge, useToast } from '../../components/ui';
import { RouteLine, TripMeta } from '../../components/ops';
import { useAction, useCurrentUser, useDB } from '../../hooks/useData';
import { advanceTrip, bookingsForDriver, tripNextStep } from '../../services/bookings';
import { actorOf } from '../../services/core';
import { TRIP_ACTION_LABELS, TRIP_FLOW, TRIP_STATUS_META, OPEN_BOOKING_STATUSES } from '../../data/constants';
import { formatDateShort, formatTime, isToday, toDateInput } from '../../utils/time';
import './driver.css';

export const ACTIVE_TRIP = ['en_route', 'arrived', 'picked_up', 'started'];
export const ENDED_TRIP = ['completed', 'no_show', 'cancelled'];

/** True when the trip is still open for the driver to work on. */
export const isOpenTrip = (b) => OPEN_BOOKING_STATUSES.includes(b.status) && !ENDED_TRIP.includes(b.tripStatus);
export const isActiveTrip = (b) => isOpenTrip(b) && ACTIVE_TRIP.includes(b.tripStatus);
export const isClosedTrip = (b) => ['cancelled', 'rejected'].includes(b.status) || ['no_show', 'cancelled'].includes(b.tripStatus);

/** Everything the driver portal needs for the signed-in user (only their own trips). */
export function useDriverData(now = Date.now()) {
  const db = useDB();
  const user = useCurrentUser();
  return useMemo(() => {
    const trips = user ? bookingsForDriver(db, user.id) : [];
    const today = toDateInput(now);
    const open = trips.filter(isOpenTrip);
    const active = open.filter((b) => ACTIVE_TRIP.includes(b.tripStatus));
    const todays = trips.filter((b) => isToday(b.pickupAt, now));
    const upcoming = open.filter((b) => toDateInput(b.pickupAt) > today);
    const completed = trips.filter((b) => b.status === 'completed').sort((a, b) => b.pickupAt.localeCompare(a.pickupAt));
    const cancelled = trips.filter(isClosedTrip).sort((a, b) => b.pickupAt.localeCompare(a.pickupAt));
    const newAssignments = open.filter((b) => b.tripStatus === 'assigned');
    // Current trip: anything in progress first, otherwise the soonest open trip.
    const current = active[0] || open[0] || null;
    const vehicle = user?.vehicleId ? db.vehicles.find((v) => v.id === user.vehicleId) : null;
    return { db, user, trips, open, active, todays, upcoming, completed, cancelled, newAssignments, current, vehicle };
  }, [db, user, now]);
}

export const passengerName = (b) => b.customer?.name || 'Passenger';

/** Card summarising one trip, linking to its detail page. */
export function TripTile({ booking: b, highlight }) {
  return (
    <Link to={`/driver/trips/${b.id}`} className={`trip-tile${highlight || b.tripStatus === 'assigned' && isOpenTrip(b) ? ' attention' : ''}`}>
      <div className="trip-tile-head">
        <span className="trip-tile-time">
          {isToday(b.pickupAt) ? 'Today' : formatDateShort(b.pickupAt)} · {formatTime(b.pickupAt)}
        </span>
        <TripStatusBadge value={b.status === 'cancelled' && !b.tripStatus ? 'cancelled' : b.tripStatus} />
      </div>
      <RouteLine booking={b} compact />
      <div className="row-between">
        <span className="pax row" style={{ gap: 6 }}><Users size={14} aria-hidden="true" /> {passengerName(b)}</span>
        <span className="xs muted mono">{b.reference}</span>
      </div>
      <TripMeta booking={b} />
    </Link>
  );
}

/**
 * Primary "next step" button for a trip. Asks for confirmation before completing.
 * Renders nothing when the trip is closed or has no next step.
 */
export function NextStepButton({ booking: b, size = 'lg', block = true }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const next = tripNextStep(b);
  const [run, { loading }] = useAction((step) => advanceTrip(b.id, step, actorOf(user)), {
    toast,
    success: (res) => `${TRIP_STATUS_META[res.tripStatus]?.label || 'Trip updated'} — ${res.reference}`,
    onDone: () => setConfirm(false),
  });
  if (!next || !isOpenTrip(b)) return null;
  const label = TRIP_ACTION_LABELS[next];
  return (
    <>
      <Button
        variant={next === 'completed' ? 'gold' : 'primary'}
        size={size}
        block={block}
        icon={Check}
        loading={loading && !confirm}
        onClick={() => (next === 'completed' ? setConfirm(true) : run(next))}
      >
        {label}
      </Button>
      <ConfirmDialog
        open={confirm}
        title="Complete this trip?"
        message={`Confirm that ${passengerName(b)} has been dropped off and trip ${b.reference} is finished. This can’t be undone from the driver app.`}
        confirmLabel="Yes, complete trip"
        loading={loading}
        onConfirm={() => run('completed')}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}

// History wording used by the sample data (live updates use TRIP_STATUS_META labels).
const SEED_LABELS = {
  assigned: ['Driver and vehicle assigned', 'Assignment changed'],
  acknowledged: 'Assignment acknowledged',
  en_route: 'Driver en route to pickup',
  arrived: 'Driver arrived at pickup',
  picked_up: 'Passenger picked up',
  started: 'Trip started',
  completed: 'Trip completed',
};

/** Vertical tracker of TRIP_FLOW with timestamps pulled from history where available. */
export function TripTracker({ booking: b }) {
  const ended = ['no_show', 'cancelled'].includes(b.tripStatus);
  const idx = TRIP_FLOW.indexOf(b.tripStatus);
  const reached = ended ? TRIP_FLOW.indexOf(b.arrivedAt ? 'arrived' : 'acknowledged') : idx;
  const whenFor = (step) => {
    const labels = [TRIP_STATUS_META[step]?.label, SEED_LABELS[step]].flat().filter(Boolean);
    const h = [...(b.history || [])].reverse().find((x) => labels.includes(x.action));
    return h ? formatTime(h.at) : step === 'arrived' && b.arrivedAt ? formatTime(b.arrivedAt) : '';
  };
  return (
    <ol className="track" aria-label="Trip progress">
      {TRIP_FLOW.map((s, i) => {
        const done = i <= reached;
        const isCurrent = !ended && i === idx + 1;
        return (
          <li key={s} className={i <= reached ? 'done' : isCurrent ? 'current' : ''} aria-current={isCurrent ? 'step' : undefined}>
            <span className="dot" aria-hidden="true">{done && <Check />}</span>
            <span>{TRIP_STATUS_META[s].label}{i <= reached ? <span className="sr-only"> (done)</span> : isCurrent ? <span className="sr-only"> (next step)</span> : null}</span>
            {i <= reached && <span className="when">{whenFor(s)}</span>}
          </li>
        );
      })}
      {ended && (
        <li className="current">
          <span className="dot" aria-hidden="true" />
          <span>{TRIP_STATUS_META[b.tripStatus].label}</span>
        </li>
      )}
    </ol>
  );
}
