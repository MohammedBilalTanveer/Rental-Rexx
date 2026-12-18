import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2, Search, XCircle, Ban, CalendarClock, Flag, UserPlus, UserMinus, Pencil, Circle, CircleDot, Phone, Mail, ExternalLink, AlertTriangle,
} from 'lucide-react';
import {
  PageHeader, Panel, Button, Badge, BookingStatusBadge, TripStatusBadge, PunctualityBadge, AvailabilityBadge, TicketStatusBadge, VehicleStatusBadge,
  Notice, KV, Timeline, Avatar, Modal, ConfirmDialog, Field, Input, Textarea, Stars, useToast,
} from '../../components/ui';
import { JourneySummary, PassengerSummary, DriverReports, BookingNotes, AssignDialog, usePortalBase } from '../../components/ops';
import { useDB, useCurrentUser, useNow, useAction, useTitle } from '../../hooks/useData';
import {
  getBooking, needsAttention, punctuality, setBookingStatus, unassignBooking, rescheduleBooking, updateBookingDetails,
} from '../../services/bookings';
import { hasPermission } from '../../services/settings';
import { actorOf } from '../../services/core';
import { vehicleImage, vehicleName, categoryLabel } from '../../services/fleet';
import { BOOKING_STATUS_META, CONTACT_METHODS, TRIP_FLOW, TRIP_STATUS_META, OPEN_BOOKING_STATUSES } from '../../data/constants';
import { formatDateTime, formatTime, toDateInput, toTimeInput, fromInputs } from '../../utils/time';
import { NotFoundState, SOURCE_LABELS, isAdminRole, phoneOf } from './core/shared';
import './core/admin-core.css';

const PRE_TRIP = ['requested', 'under_review', 'confirmed', 'driver_assigned'];

const STATUS_DIALOGS = {
  confirmed: { title: 'Confirm booking', label: 'Confirm booking', message: 'The customer will be notified that Rentel Rexx has confirmed this booking.', success: 'Booking confirmed' },
  under_review: { title: 'Mark under review', label: 'Mark under review', message: 'Lets the customer know the team is reviewing the request.', success: 'Marked under review' },
  rejected: { title: 'Reject booking request', label: 'Reject request', message: 'The customer will be told the request cannot be fulfilled. Please give a reason — it is shared with the customer.', danger: true, reason: true, success: 'Booking rejected' },
  cancelled: { title: 'Cancel booking', label: 'Cancel booking', message: 'The customer and any assigned driver will be notified. Please give a reason — it is shared with the customer.', danger: true, reason: true, success: 'Booking cancelled' },
  completed: { title: 'Mark trip completed', label: 'Mark completed', message: 'Use this if the driver could not complete the trip in their portal. The completion time is recorded now.', success: 'Booking marked completed' },
};

export default function AdminBookingDetail() {
  const { id } = useParams();
  const db = useDB();
  const user = useCurrentUser();
  const base = usePortalBase();
  const now = useNow(30000);
  const toast = useToast();
  const b = getBooking(db, id);
  useTitle(b ? `Booking ${b.reference}` : 'Booking not found');

  const [dialog, setDialog] = useState(null); // status key | 'reschedule' | 'unassign' | 'edit'
  const [assignOpen, setAssignOpen] = useState(false);
  const [reason, setReason] = useState('');

  const canManage = hasPermission(db, user, 'bookings.manage');
  const canAssign = hasPermission(db, user, 'bookings.assign');
  const canOpenAdmin = isAdminRole(user);
  const ticketBase = base === '/ops' ? '/admin' : base;

  const closeDialog = () => { setDialog(null); setReason(''); };
  const [runStatus, statusState] = useAction(
    ({ status, why }) => setBookingStatus(b.id, status, actorOf(user), why),
    { toast, success: () => STATUS_DIALOGS[dialog]?.success || 'Booking updated', onDone: closeDialog }
  );
  const [runUnassign, unassignState] = useAction(() => unassignBooking(b.id, actorOf(user)), { toast, success: 'Driver and vehicle unassigned', onDone: closeDialog });

  const related = useMemo(() => {
    if (!b) return null;
    return {
      driver: db.employees.find((e) => e.id === b.driverId),
      vehicle: db.vehicles.find((v) => v.id === b.vehicleId),
      customer: db.customers.find((c) => c.id === b.customerId),
      tickets: db.tickets.filter((t) => t.bookingId === b.id),
      rating: db.ratings.find((r) => r.bookingId === b.id),
    };
  }, [db, b]);

  if (!b) {
    return (
      <div>
        <PageHeader title="Booking not found" breadcrumb={[{ label: 'Bookings', to: `${base}/bookings` }, { label: 'Not found' }]} />
        <NotFoundState title="We couldn’t find this booking" backTo={`${base}/bookings`} backLabel="Back to bookings">
          The reference “{id}” does not match any booking stored in this browser. It may have been removed or the demo data was reset.
        </NotFoundState>
      </div>
    );
  }

  const { driver, vehicle, customer, tickets, rating } = related;
  const attention = needsAttention(db, b, now);
  const p = punctuality(b, db.settings.gracePeriodMinutes, now);
  const isOpen = OPEN_BOOKING_STATUSES.includes(b.status);
  const preTrip = PRE_TRIP.includes(b.status);

  const act = {
    confirm: canManage && ['requested', 'under_review'].includes(b.status),
    review: canManage && b.status === 'requested',
    reject: canManage && ['requested', 'under_review'].includes(b.status),
    cancel: canManage && ['confirmed', 'driver_assigned'].includes(b.status),
    reschedule: canManage && preTrip,
    complete: canManage && b.status === 'in_progress',
    assign: canAssign && preTrip,
    unassign: canAssign && preTrip && !!b.driverId,
    edit: canManage && isOpen,
  };
  const anyAction = Object.values(act).some(Boolean);
  const statusCfg = STATUS_DIALOGS[dialog];
  const tripIdx = TRIP_FLOW.indexOf(b.tripStatus);

  return (
    <div>
      <PageHeader
        breadcrumb={[{ label: 'Bookings', to: `${base}/bookings` }, { label: b.reference }]}
        title={<span className="mono" style={{ fontFamily: 'var(--font-display)' }}>{b.reference}</span>}
        actions={
          <div className="cluster">
            <BookingStatusBadge value={b.status} />
            {b.tripStatus && <TripStatusBadge value={b.tripStatus} />}
          </div>
        }
      />
      <div className="ac-meta-row">
        <span>Created {formatDateTime(b.createdAt)}</span>
        <span className="ac-sep" aria-hidden="true">•</span>
        <span>Source: {SOURCE_LABELS[b.source] || b.source}</span>
        <span className="ac-sep" aria-hidden="true">•</span>
        <span>Last updated {formatDateTime(b.updatedAt)}</span>
      </div>

      <div className="stack" style={{ marginBottom: 'var(--sp-5)' }}>
        {attention && (
          <Notice tone="warn" title={`Needs attention — ${attention}.`} icon={AlertTriangle}>
            {attention === 'No driver assigned' && 'Pickup is within 24 hours and no driver is assigned.'}
            {attention === 'Awaiting review' && 'This request has not been confirmed yet.'}
            {attention === 'Delayed pickup' && 'The scheduled pickup time has passed the grace period without a recorded arrival on time.'}
            {attention === 'Driver report' && 'The driver filed a report in the last 6 hours — see Driver reports.'}
            {attention === 'Not yet acknowledged' && 'The driver has not acknowledged this assignment and pickup is within 3 hours.'}
          </Notice>
        )}
        {(b.status === 'cancelled' || b.status === 'rejected') && (
          <Notice tone={b.status === 'rejected' ? 'danger' : 'neutral'} title={`${BOOKING_STATUS_META[b.status].label}.`}>
            {b.cancellationReason || 'No reason recorded.'}
          </Notice>
        )}
        {b.isDemoSubmission && <Notice tone="gold">Demo request — submitted in this browser only. Nothing was sent to Rentel Rexx.</Notice>}
      </div>

      {anyAction ? (
        <div className="ac-actionbar" role="toolbar" aria-label="Booking actions">
          <span className="ac-actionbar-label">Actions</span>
          {act.confirm && <Button variant="primary" size="sm" icon={CheckCircle2} onClick={() => setDialog('confirmed')}>Confirm</Button>}
          {act.review && <Button size="sm" icon={Search} onClick={() => setDialog('under_review')}>Mark under review</Button>}
          {act.assign && <Button variant={b.driverId ? 'outline' : 'gold'} size="sm" icon={UserPlus} onClick={() => setAssignOpen(true)}>{b.driverId ? 'Change driver & vehicle' : 'Assign driver & vehicle'}</Button>}
          {act.unassign && <Button size="sm" icon={UserMinus} onClick={() => setDialog('unassign')}>Unassign</Button>}
          {act.reschedule && <Button size="sm" icon={CalendarClock} onClick={() => setDialog('reschedule')}>Reschedule</Button>}
          {act.complete && <Button variant="primary" size="sm" icon={Flag} onClick={() => setDialog('completed')}>Mark completed</Button>}
          {act.edit && <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setDialog('edit')}>Edit details</Button>}
          <span className="ac-spacer" />
          {act.reject && <Button variant="danger" size="sm" icon={XCircle} onClick={() => setDialog('rejected')}>Reject</Button>}
          {act.cancel && <Button variant="danger" size="sm" icon={Ban} onClick={() => setDialog('cancelled')}>Cancel booking</Button>}
        </div>
      ) : (
        !isOpen ? null : <p className="small muted mb-4">Your role can view this booking but not change it.</p>
      )}

      <div className="split">
        <div className="stack-lg" style={{ minWidth: 0 }}>
          <Panel title="Journey"><JourneySummary booking={b} showMapsLinks /></Panel>
          <Panel title="Passengers & vehicle request"><PassengerSummary booking={b} /></Panel>
          <Panel
            title="Customer"
            actions={customer && canOpenAdmin ? <Button variant="ghost" size="sm" to={`/admin/customers/${customer.id}`} iconRight={ExternalLink}>Customer record</Button> : null}
          >
            <KV
              items={[
                ['Name', b.customer.name],
                ['Email', b.customer.email ? <a key="e" href={`mailto:${b.customer.email}`} style={{ textDecoration: 'underline' }}>{b.customer.email}</a> : null],
                ['Phone', phoneOf(b.customer) ? <a key="p" href={`tel:${phoneOf(b.customer).replace(/\s/g, '')}`} style={{ textDecoration: 'underline' }}>{phoneOf(b.customer)}</a> : null],
                ['Preferred contact', CONTACT_METHODS[b.customer.contactMethod] || b.customer.contactMethod],
                ['Account', customer ? <span key="a" className="cluster">Registered customer {customer.flagged && <Badge tone="danger">Flagged</Badge>}</span> : 'Guest booking (no linked account)'],
              ]}
            />
          </Panel>
          <Panel title="Status history" actions={<span className="xs muted">{b.history.length} entries · newest first</span>}>
            <Timeline entries={[...b.history].reverse()} formatAt={formatDateTime} />
          </Panel>
          <Panel title="Driver reports"><DriverReports booking={b} /></Panel>
        </div>

        <aside className="stack-lg" style={{ minWidth: 0 }} aria-label="Assignment and service details">
          <Panel title="Assignment">
            {driver ? (
              <div className="stack">
                <div className="ac-person">
                  <Avatar name={driver.name} navy />
                  <div>
                    <div className="strong">{driver.name}</div>
                    <div className="xs muted">{driver.employeeNo}</div>
                  </div>
                </div>
                <div className="cluster small">
                  {driver.phone && <a href={`tel:${phoneOf(driver).replace(/\s/g, '')}`} className="row" style={{ gap: 4 }}><Phone size={14} aria-hidden="true" />{phoneOf(driver)}</a>}
                  <AvailabilityBadge value={driver.availability} />
                </div>
              </div>
            ) : (
              <Notice tone={isOpen ? 'warn' : 'neutral'}>{isOpen ? 'No driver assigned yet.' : 'No driver was assigned.'}</Notice>
            )}
            <hr className="ac-divider" />
            {vehicle ? (
              <div className="stack-sm">
                <div className="ac-vehicle">
                  <img src={vehicleImage(vehicle, 300)} alt={`${vehicleName(vehicle)} (sample photo)`} loading="lazy" />
                  <div style={{ minWidth: 0 }}>
                    <div className="strong mono">{vehicle.registration}</div>
                    <div className="small">{vehicleName(vehicle)}</div>
                    <div className="xs muted">{categoryLabel(db, vehicle.category)} · {vehicle.passengers} pax · {vehicle.luggage} bags</div>
                  </div>
                </div>
                <div className="cluster">
                  <VehicleStatusBadge value={vehicle.status} />
                  {b.passengers > vehicle.passengers && <Badge tone="danger">Over capacity</Badge>}
                  {vehicle.category !== b.vehicleCategory && <Badge tone="warn">Differs from requested category</Badge>}
                </div>
              </div>
            ) : (
              <p className="small muted mb-0">No vehicle allocated. Requested: {categoryLabel(db, b.vehicleCategory)}.</p>
            )}
            {b.driverId && (
              <>
                <hr className="ac-divider" />
                <h3 className="small strong mb-2">Trip progress <span className="muted" style={{ fontWeight: 400 }}>(driver-entered)</span></h3>
                {b.tripStatus === 'no_show' || b.tripStatus === 'cancelled' ? (
                  <TripStatusBadge value={b.tripStatus} />
                ) : (
                  <ol className="ac-steps">
                    {TRIP_FLOW.map((s, i) => {
                      const state = i < tripIdx || (i === tripIdx && s === 'completed') ? 'done' : i === tripIdx ? 'current' : '';
                      const Icon = state === 'done' ? CheckCircle2 : state === 'current' ? CircleDot : Circle;
                      return (
                        <li key={s} className={state} aria-current={state === 'current' ? 'step' : undefined}>
                          <Icon aria-hidden="true" />{TRIP_STATUS_META[s].label}
                          <span className="sr-only">{state === 'done' ? ' — done' : state === 'current' ? ' — current' : ' — not yet'}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </>
            )}
          </Panel>

          <Panel title="Punctuality">
            <div className="stack-sm">
              <div><PunctualityBadge value={p.key} minutes={p.minutes} overdue={p.overdue} /></div>
              <KV
                items={[
                  ['Scheduled pickup', formatTime(b.pickupAt)],
                  ['Driver-entered arrival', b.arrivedAt ? formatTime(b.arrivedAt) : 'Not recorded'],
                  ['GPS arrival (sample)', b.gpsArrivalAt ? formatTime(b.gpsArrivalAt) : 'No sample reading'],
                  ['Measured from', p.source === 'driver' ? 'Driver-entered arrival' : p.source === 'gps' ? 'Sample GPS reading' : '—'],
                ]}
              />
              <p className="xs muted mb-0">Grace period {db.settings.gracePeriodMinutes} min. GPS readings are sample demo data, not live tracking.</p>
            </div>
          </Panel>

          <Panel title="Internal notes"><BookingNotes booking={b} canAdd={canManage || canAssign} /></Panel>

          <Panel title="Linked support tickets" flush>
            {tickets.length ? (
              <ul className="list">
                {tickets.map((t) => (
                  <li key={t.id}>
                    {canOpenAdmin ? (
                      <Link to={`${ticketBase}/tickets/${t.id}`} className="ac-item">
                        <span className="ac-item-main"><span className="ac-item-title"><span className="mono">{t.reference}</span> {t.subject}</span></span>
                        <TicketStatusBadge value={t.status} />
                      </Link>
                    ) : (
                      <div className="ac-item">
                        <span className="ac-item-main"><span className="ac-item-title"><span className="mono">{t.reference}</span> {t.subject}</span></span>
                        <TicketStatusBadge value={t.status} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted mb-0" style={{ padding: 'var(--sp-4) var(--sp-5)' }}>No support tickets reference this booking.</p>
            )}
          </Panel>

          <Panel title="Customer rating">
            {rating ? (
              <div className="stack-sm">
                <div className="cluster"><Stars value={rating.score} /> <strong>{rating.score}/5</strong> {rating.flagged && <Badge tone="warn">Flagged for review</Badge>}</div>
                {rating.comment ? <p className="small mb-0">“{rating.comment}”</p> : <p className="small muted mb-0">No written comment.</p>}
                <p className="xs muted mb-0">Submitted {formatDateTime(rating.createdAt)}</p>
              </div>
            ) : (
              <p className="small muted mb-0">{b.status === 'completed' ? 'The customer has not rated this trip yet.' : 'Ratings are available after the trip is completed.'}</p>
            )}
          </Panel>

          {customer?.email && (
            <p className="xs muted mb-0 row" style={{ gap: 6 }}><Mail size={12} aria-hidden="true" /> Customer notifications are simulated in this demo.</p>
          )}
        </aside>
      </div>

      {/* --- Dialogs --- */}
      {statusCfg && (
        <ConfirmDialog
          open
          title={statusCfg.title}
          message={statusCfg.message}
          confirmLabel={statusCfg.label}
          danger={statusCfg.danger}
          loading={statusState.loading}
          confirmDisabled={statusCfg.reason && !reason.trim()}
          onClose={closeDialog}
          onConfirm={() => runStatus({ status: dialog, why: reason.trim() })}
        >
          <p className="small muted">{b.reference} · {b.customer.name} · {formatDateTime(b.pickupAt)}</p>
          {statusCfg.reason ? (
            <Field label="Reason" required error={statusState.error && !reason.trim() ? 'A reason is required.' : undefined}>
              <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus placeholder="e.g. No suitable vehicle available at the requested time" />
            </Field>
          ) : (
            <Field label="Note for the history" optional>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          )}
          {statusState.error && <Notice tone="danger" className="mt-4">{statusState.error}</Notice>}
        </ConfirmDialog>
      )}

      {dialog === 'unassign' && (
        <ConfirmDialog
          open
          danger
          title="Unassign driver and vehicle?"
          message={`${driver?.name || 'The driver'} will be notified that ${b.reference} is no longer assigned to them. The booking returns to Confirmed.`}
          confirmLabel="Unassign"
          loading={unassignState.loading}
          onClose={closeDialog}
          onConfirm={() => runUnassign()}
        >
          {unassignState.error && <Notice tone="danger">{unassignState.error}</Notice>}
        </ConfirmDialog>
      )}

      {dialog === 'reschedule' && <RescheduleDialog booking={b} onClose={closeDialog} />}
      {dialog === 'edit' && <EditDetailsDialog booking={b} onClose={closeDialog} />}
      {assignOpen && <AssignDialog open booking={b} onClose={() => setAssignOpen(false)} />}
    </div>
  );
}

function RescheduleDialog({ booking: b, onClose }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [date, setDate] = useState(toDateInput(b.pickupAt));
  const [time, setTime] = useState(toTimeInput(b.pickupAt));
  const [rDate, setRDate] = useState(b.returnAt ? toDateInput(b.returnAt) : '');
  const [rTime, setRTime] = useState(b.returnAt ? toTimeInput(b.returnAt) : '');
  const [why, setWhy] = useState('');
  const [local, setLocal] = useState({});
  const [run, { loading, error }] = useAction(
    (args) => rescheduleBooking(b.id, args, actorOf(user), why.trim()),
    { toast, success: 'Booking rescheduled', onDone: onClose }
  );
  const submit = (e) => {
    e.preventDefault();
    const pickupAt = fromInputs(date, time);
    const returnAt = b.type === 'return' ? fromInputs(rDate, rTime) : null;
    const errs = {};
    if (!pickupAt) errs.pickup = 'Choose a pickup date and time.';
    if (b.type === 'return' && !returnAt) errs.ret = 'Choose a return date and time.';
    else if (returnAt && pickupAt && new Date(returnAt) <= new Date(pickupAt)) errs.ret = 'Return must be after the pickup time.';
    setLocal(errs);
    if (Object.keys(errs).length) return;
    run({ pickupAt, returnAt });
  };
  const newPickup = fromInputs(date, time);
  const inPast = newPickup && new Date(newPickup).getTime() < Date.now();
  return (
    <Modal
      open
      onClose={onClose}
      title="Reschedule booking"
      description={`${b.reference} · currently ${formatDateTime(b.pickupAt)}${b.returnAt ? ` · return ${formatDateTime(b.returnAt)}` : ''}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="ac-reschedule" loading={loading}>Save new time</Button>
        </>
      }
    >
      <form id="ac-reschedule" className="form-grid" noValidate onSubmit={submit}>
        <Field label="Pickup date" required error={local.pickup}>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Pickup time" required hint="Melbourne time">
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} step={300} />
        </Field>
        {b.type === 'return' && (
          <>
            <Field label="Return date" required error={local.ret}>
              <Input type="date" value={rDate} onChange={(e) => setRDate(e.target.value)} min={date} />
            </Field>
            <Field label="Return time" required hint="Melbourne time">
              <Input type="time" value={rTime} onChange={(e) => setRTime(e.target.value)} step={300} />
            </Field>
          </>
        )}
        <Field label="Reason" optional className="full" hint="Shown in the booking history.">
          <Textarea rows={2} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. Customer requested a later pickup by phone" />
        </Field>
      </form>
      <div className="stack-sm mt-4">
        {inPast && <Notice tone="warn">The new pickup time is in the past.</Notice>}
        {b.driverId && <Notice tone="info">The assigned driver and the customer will be notified. Re-check the driver’s schedule for conflicts.</Notice>}
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </Modal>
  );
}

function EditDetailsDialog({ booking: b, onClose }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [f, setF] = useState({
    passengers: String(b.passengers || 1),
    standard: String(b.luggage?.standard || 0),
    large: String(b.luggage?.large || 0),
    specialRequests: b.specialRequests || '',
    instructions: b.pickup.instructions || '',
  });
  const [errs, setErrs] = useState({});
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [run, { loading, error }] = useAction(
    (patch) => updateBookingDetails(b.id, patch, actorOf(user)),
    { toast, success: 'Booking details updated', onDone: onClose }
  );
  const submit = (e) => {
    e.preventDefault();
    const n = Number(f.passengers);
    const e2 = {};
    if (!Number.isInteger(n) || n < 1 || n > 20) e2.passengers = 'Enter between 1 and 20 passengers.';
    if (!(Number(f.standard) >= 0)) e2.standard = 'Enter 0 or more.';
    if (!(Number(f.large) >= 0)) e2.large = 'Enter 0 or more.';
    setErrs(e2);
    if (Object.keys(e2).length) return;
    run({
      passengers: n,
      luggage: { standard: Number(f.standard), large: Number(f.large) },
      specialRequests: f.specialRequests.trim(),
      pickup: { ...b.pickup, instructions: f.instructions.trim() },
    });
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Edit booking details"
      description={`${b.reference} · changes are recorded in the status history.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="ac-edit-booking" loading={loading}>Save details</Button>
        </>
      }
    >
      <form id="ac-edit-booking" className="form-grid" noValidate onSubmit={submit}>
        <Field label="Passengers" required error={errs.passengers}>
          <Input type="number" min={1} max={20} value={f.passengers} onChange={set('passengers')} />
        </Field>
        <div />
        <Field label="Standard bags" error={errs.standard}>
          <Input type="number" min={0} value={f.standard} onChange={set('standard')} />
        </Field>
        <Field label="Large bags" error={errs.large}>
          <Input type="number" min={0} value={f.large} onChange={set('large')} />
        </Field>
        <Field label="Pickup instructions" optional className="full">
          <Textarea rows={2} value={f.instructions} onChange={set('instructions')} />
        </Field>
        <Field label="Special requests" optional className="full">
          <Textarea rows={3} value={f.specialRequests} onChange={set('specialRequests')} />
        </Field>
      </form>
      {error && <Notice tone="danger" className="mt-4">{error}</Notice>}
    </Modal>
  );
}
