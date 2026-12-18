// Shared operations components used by admin, dispatcher, support and driver screens.
import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, MapPin, Navigation, Plane, Clock, Users, Briefcase, Baby, Accessibility, StickyNote } from 'lucide-react';
import { useDB, useAction, useCurrentUser } from '../../hooks/useData';
import { Button, Field, Select, Textarea, Modal, Notice, KV, useToast, Avatar, AvailabilityBadge } from '../ui';
import { assignBooking, findConflicts, addBookingNote } from '../../services/bookings';
import { actorOf } from '../../services/core';
import { categoryLabel, vehicleName } from '../../services/fleet';
import { formatDateTime, formatDate, formatTime } from '../../utils/time';
import { DRIVER_REPORT_TYPES } from '../../data/constants';

/** First path segment, e.g. '/admin' or '/ops' — lets pages be mounted in several portals. */
export function usePortalBase() {
  const { pathname } = useLocation();
  return `/${pathname.split('/')[1] || ''}`;
}

export const bookingTypeLabel = (db, type) => db.settings.bookingTypes.find((t) => t.id === type)?.label || type;

/** Google Maps search link for an address (opens externally; no in-app navigation). */
export const mapsLink = (address) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** Journey summary used on every booking detail screen. */
export function JourneySummary({ booking: b, showMapsLinks }) {
  const db = useDB();
  const rows = [
    ['Booking type', bookingTypeLabel(db, b.type)],
    ['Pickup', <span key="p">{formatDate(b.pickupAt)} · <strong>{formatTime(b.pickupAt)}</strong> <span className="muted small">(Melbourne time)</span></span>],
    b.type === 'return' && ['Return', formatDateTime(b.returnAt)],
    b.type === 'hourly' && ['Duration', `${b.hours} hours`],
    ['Pickup address', <AddressLine key="pa" address={b.pickup.address} link={showMapsLinks} />],
    b.pickup.instructions && ['Pickup instructions', b.pickup.instructions],
    ...(b.stops || []).map((s, i) => [`Stop ${i + 1}`, s]),
    b.dropoff.address ? ['Drop-off address', <AddressLine key="da" address={b.dropoff.address} link={showMapsLinks} />] : b.type === 'hourly' && ['Drop-off', 'As directed during hire'],
    b.airport && ['Airport', `${b.airport.name || b.airport.airportId} · ${b.airport.terminal || ''} · ${b.airport.direction === 'pickup' ? 'Arrival pickup' : 'Departure drop-off'}`],
    b.airport?.flightNumber && ['Flight number', b.airport.flightNumber.toUpperCase()],
  ];
  return <KV items={rows} />;
}

function AddressLine({ address, link }) {
  if (!link) return address;
  return (
    <span>
      {address}{' '}
      <a className="small" href={mapsLink(address)} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline', whiteSpace: 'nowrap' }}>
        Open in maps ↗
      </a>
    </span>
  );
}

export function PassengerSummary({ booking: b }) {
  const db = useDB();
  const reqVehicle = db.vehicles.find((v) => v.id === b.requestedVehicleId);
  return (
    <KV
      items={[
        ['Vehicle category', categoryLabel(db, b.vehicleCategory)],
        reqVehicle && ['Preferred vehicle', `${vehicleName(reqVehicle)}`],
        ['Passengers', b.passengers],
        ['Luggage', `${b.luggage?.standard || 0} standard · ${b.luggage?.large || 0} large`],
        b.childSeats?.count > 0 && ['Child seats', `${b.childSeats.count}${b.childSeats.notes ? ` — ${b.childSeats.notes}` : ''}`],
        b.accessibility && ['Accessibility', b.accessibility],
        b.specialRequests && ['Special requests', b.specialRequests],
        b.notes && ['Additional notes', b.notes],
      ]}
    />
  );
}

/** Compact icon list of a booking for cards (driver/customer views). */
export function TripMeta({ booking: b }) {
  return (
    <ul className="cluster small muted" style={{ listStyle: 'none', padding: 0, gap: 14 }}>
      <li className="row" style={{ gap: 4 }}><Clock size={14} aria-hidden="true" /> {formatDateTime(b.pickupAt)}</li>
      <li className="row" style={{ gap: 4 }}><Users size={14} aria-hidden="true" /> {b.passengers} pax</li>
      <li className="row" style={{ gap: 4 }}><Briefcase size={14} aria-hidden="true" /> {(b.luggage?.standard || 0) + (b.luggage?.large || 0)} bags</li>
      {b.airport && <li className="row" style={{ gap: 4 }}><Plane size={14} aria-hidden="true" /> {b.airport.flightNumber || b.airport.terminal}</li>}
      {b.childSeats?.count > 0 && <li className="row" style={{ gap: 4 }}><Baby size={14} aria-hidden="true" /> {b.childSeats.count} child seat</li>}
      {b.accessibility && <li className="row" style={{ gap: 4 }}><Accessibility size={14} aria-hidden="true" /> Access needs</li>}
    </ul>
  );
}

/** Pickup → drop-off route line. */
export function RouteLine({ booking: b, compact }) {
  return (
    <div className="stack-sm" style={{ gap: compact ? 2 : 6 }}>
      <div className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
        <MapPin size={16} style={{ color: 'var(--gold-600)', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
        <span><span className="sr-only">Pickup: </span>{b.pickup.address}</span>
      </div>
      <div className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
        <Navigation size={16} style={{ color: 'var(--navy-600)', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
        <span><span className="sr-only">Drop-off: </span>{b.dropoff.address || (b.type === 'hourly' ? `Hourly hire · ${b.hours} h` : '—')}</span>
      </div>
    </div>
  );
}

/** Driver reports listed for operations. */
export function DriverReports({ booking: b }) {
  if (!b.reports?.length) return <p className="muted small mb-0">No driver reports.</p>;
  return (
    <ul className="list">
      {b.reports.map((r) => (
        <li key={r.id} style={{ paddingLeft: 0, paddingRight: 0 }}>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <AlertTriangle size={16} style={{ color: 'var(--warn)', flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
            <div>
              <strong>{DRIVER_REPORT_TYPES[r.type]}</strong>{r.delayMinutes ? ` · ~${r.delayMinutes} min` : ''}
              <div className="small">{r.text}</div>
              <div className="xs muted">{formatDateTime(r.at)} · {r.by?.name} (driver-entered)</div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Internal notes list + add form. */
export function BookingNotes({ booking: b, canAdd = true }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [text, setText] = useState('');
  const [run, { loading, error }] = useAction((t) => addBookingNote(b.id, t, actorOf(user)), { onDone: () => setText(''), success: 'Note added', toast });
  return (
    <div className="stack">
      {b.internalNotes?.length ? (
        <ul className="list">
          {b.internalNotes.map((n) => (
            <li key={n.id} style={{ paddingLeft: 0, paddingRight: 0 }}>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <StickyNote size={16} style={{ color: 'var(--gold-600)', flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                <div>
                  <div className="small">{n.text}</div>
                  <div className="xs muted">{formatDateTime(n.at)} · {n.by?.name}</div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small mb-0">No internal notes yet.</p>
      )}
      {canAdd && (
        <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); run(text); }}>
          <Field label="Add internal note" error={error}>
            <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Operational instructions or context for the team" />
          </Field>
          <div><Button type="submit" size="sm" variant="primary" loading={loading} disabled={!text.trim()}>Add note</Button></div>
        </form>
      )}
    </div>
  );
}

/**
 * Manual dispatch dialog: choose driver + vehicle, shows basic conflicts before saving.
 * <AssignDialog open booking onClose />
 */
export function AssignDialog({ open, booking: b, onClose }) {
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const [driverId, setDriverId] = useState(b?.driverId || '');
  const [vehicleId, setVehicleId] = useState(b?.vehicleId || '');
  const [ack, setAck] = useState(false);
  const drivers = db.employees.filter((e) => e.role === 'driver');
  const conflicts = useMemo(() => (b ? findConflicts(db, b, { driverId, vehicleId }) : []), [db, b, driverId, vehicleId]);
  const [run, { loading, error }] = useAction(() => assignBooking(b.id, { driverId, vehicleId }, actorOf(user)), {
    success: 'Driver and vehicle assigned', toast, onDone: onClose,
  });
  const onDriver = (id) => {
    setDriverId(id);
    setAck(false);
    const d = drivers.find((x) => x.id === id);
    if (d?.vehicleId && !vehicleId) setVehicleId(d.vehicleId);
  };
  if (!b) return null;
  const selectedDriver = drivers.find((d) => d.id === driverId);
  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={`${b.driverId ? 'Change' : 'Assign'} driver & vehicle`}
      description={`${b.reference} · ${formatDateTime(b.pickupAt)} · ${b.passengers} passenger${b.passengers > 1 ? 's' : ''} · ${categoryLabel(db, b.vehicleCategory)} requested`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={loading} disabled={!driverId || !vehicleId || (conflicts.length > 0 && !ack)} onClick={() => run()}>
            {conflicts.length ? 'Assign anyway' : 'Assign'}
          </Button>
        </>
      }
    >
      <div className="stack">
        <div className="form-grid">
          <Field label="Driver" required>
            <Select value={driverId} onChange={(e) => onDriver(e.target.value)} placeholder="Choose a driver"
              options={drivers.map((d) => ({ value: d.id, label: `${d.name}${d.status !== 'active' ? ` (${d.status})` : ` — ${(d.availability || '').replace('_', ' ')}`}`, disabled: d.status !== 'active' }))} />
          </Field>
          <Field label="Vehicle" required>
            <Select value={vehicleId} onChange={(e) => { setVehicleId(e.target.value); setAck(false); }} placeholder="Choose a vehicle"
              options={db.vehicles.map((v) => ({ value: v.id, label: `${v.registration} · ${vehicleName(v)} · ${v.passengers} pax${v.category === b.vehicleCategory ? ' ✓ requested category' : ''}${v.status === 'in_service' || v.status === 'inactive' ? ` (${v.status.replace('_', ' ')})` : ''}` }))} />
          </Field>
        </div>
        {selectedDriver && (
          <div className="row small">
            <Avatar name={selectedDriver.name} /> <span>{selectedDriver.name} · {selectedDriver.phone}</span> <AvailabilityBadge value={selectedDriver.availability} />
          </div>
        )}
        {driverId && vehicleId && (conflicts.length ? (
          <Notice tone="warn" title="Possible conflicts:">
            <ul style={{ margin: '6px 0 8px' }}>
              {conflicts.map((c, i) => (
                <li key={i}>{c.message} {c.bookingId && <Link to={`${window.location.pathname.split('/').slice(0, 2).join('/')}/bookings/${c.bookingId}`} onClick={onClose} style={{ textDecoration: 'underline' }}>View</Link>}</li>
              ))}
            </ul>
            <label className="check"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> <span>I have reviewed these conflicts and want to continue.</span></label>
          </Notice>
        ) : (
          <Notice tone="ok">No obvious conflicts found in the demo schedule.</Notice>
        ))}
        <p className="xs muted mb-0">Manual dispatch — automatic assignment is not part of this release. Conflict checks use estimated trip durations and are indicative only.</p>
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </Modal>
  );
}
