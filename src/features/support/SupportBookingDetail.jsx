import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarClock, UserCheck, Satellite, TicketPlus, Mail, Phone, SearchX } from 'lucide-react';
import { useDB, useNow, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, Button, Badge, KV, Timeline, EmptyState, Stars, Notice, BookingStatusBadge, TripStatusBadge, PunctualityBadge,
  TicketStatusBadge, PriorityBadge, AvailabilityBadge, VehicleStatusBadge,
} from '../../components/ui';
import { usePortalBase, JourneySummary, PassengerSummary, DriverReports, BookingNotes, RouteLine } from '../../components/ops';
import { getBooking, punctuality } from '../../services/bookings';
import { vehicleName, categoryLabel } from '../../services/fleet';
import { CONTACT_METHODS } from '../../data/constants';
import { formatDateTime, formatTime, minutesBetween } from '../../utils/time';
import { NewTicketModal, REVIEW_OUTCOMES } from './shared';
import './support.css';

const diffText = (m) => (m === null || m === undefined ? '—' : m === 0 ? 'Exactly on time' : `${Math.abs(m)} min ${m > 0 ? 'late' : 'early'}`);

export default function SupportBookingDetail() {
  const { id } = useParams();
  const db = useDB();
  const now = useNow();
  const base = usePortalBase();
  const b = getBooking(db, id);
  useTitle(b ? `Booking ${b.reference}` : 'Booking not found');
  const [ticketOpen, setTicketOpen] = useState(false);

  if (!b) {
    return (
      <div className="stack-lg">
        <PageHeader title="Booking not found" breadcrumb={[{ label: 'Booking monitoring', to: `${base}/bookings` }, { label: 'Not found' }]} />
        <EmptyState icon={SearchX} title="We couldn't find that booking" action={<Button to={`${base}/bookings`}>Back to bookings</Button>}>
          It may have been removed when the demo data was reset.
        </EmptyState>
      </div>
    );
  }

  const grace = db.settings.gracePeriodMinutes;
  const p = punctuality(b, grace, now);
  const driver = db.employees.find((e) => e.id === b.driverId);
  const vehicle = db.vehicles.find((v) => v.id === b.vehicleId);
  const customer = db.customers.find((c) => c.id === b.customerId);
  const tickets = db.tickets.filter((t) => t.bookingId === b.id).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const rating = db.ratings.find((r) => r.bookingId === b.id);
  const driverDiff = b.arrivedAt ? minutesBetween(b.pickupAt, b.arrivedAt) : null;
  const gpsDiff = b.gpsArrivalAt ? minutesBetween(b.pickupAt, b.gpsArrivalAt) : null;

  return (
    <div className="stack-lg">
      <PageHeader
        breadcrumb={[{ label: 'Booking monitoring', to: `${base}/bookings` }, { label: b.reference }]}
        title={<span className="mono">{b.reference}</span>}
        subtitle={`${b.customer.name} · ${formatDateTime(b.pickupAt)} (Melbourne time)`}
        actions={
          <>
            <BookingStatusBadge value={b.status} />
            {b.driverId && <TripStatusBadge value={b.tripStatus} />}
            <Button variant="primary" icon={TicketPlus} onClick={() => setTicketOpen(true)}>Open ticket</Button>
          </>
        }
      />

      <div className="split">
        <div className="stack">
          <Panel
            title="Punctuality"
            actions={<PunctualityBadge value={p.key} minutes={p.minutes} overdue={p.overdue} />}
            footer={<span className="xs muted">Grace period {grace} min. Result uses the driver-entered arrival when available, otherwise the GPS sample. GPS data is a sample — not live tracking.</span>}
          >
            <div className="rr-punct">
              <div className="rr-punct-cell primary">
                <div className="k"><CalendarClock aria-hidden="true" /> Scheduled pickup</div>
                <div className="v">{formatTime(b.pickupAt)}</div>
                <div className="s">{formatDateTime(b.pickupAt)}</div>
              </div>
              <div className="rr-punct-cell">
                <div className="k"><UserCheck aria-hidden="true" /> Driver-entered arrival</div>
                <div className="v">{b.arrivedAt ? formatTime(b.arrivedAt) : '—'}</div>
                <div className="s">{b.arrivedAt ? diffText(driverDiff) : 'Not recorded by driver'}</div>
              </div>
              <div className="rr-punct-cell gps">
                <div className="k"><Satellite aria-hidden="true" /> GPS-sample arrival</div>
                <div className="v">{b.gpsArrivalAt ? formatTime(b.gpsArrivalAt) : '—'}</div>
                <div className="s">{b.gpsArrivalAt ? `${diffText(gpsDiff)} · sample — not live tracking` : 'No GPS sample'}</div>
              </div>
            </div>
            {p.overdue && <Notice tone="danger" className="mt-4">Pickup was due {p.minutes} min ago and no arrival has been recorded. Check with operations before contacting the customer.</Notice>}
          </Panel>

          <Panel title="Journey"><JourneySummary booking={b} /></Panel>
          <Panel title="Passengers & requirements"><PassengerSummary booking={b} /></Panel>
          <Panel title="Driver reports"><DriverReports booking={b} /></Panel>
          <Panel title="Status history"><Timeline entries={[...b.history].reverse()} formatAt={formatDateTime} /></Panel>
          <Panel title="Internal notes"><BookingNotes booking={b} /></Panel>
        </div>

        <aside className="rr-side" aria-label="Booking context">
          <Panel title="Customer contact">
            <KV items={[
              ['Name', b.customer.name],
              ['Email', b.customer.email ? <a href={`mailto:${b.customer.email}`} className="row" style={{ gap: 4 }}><Mail size={14} aria-hidden="true" />{b.customer.email}</a> : null],
              ['Phone', b.customer.phone ? <a href={`tel:${(b.customer.countryCode || '') + b.customer.phone.replace(/\s/g, '')}`} className="row" style={{ gap: 4 }}><Phone size={14} aria-hidden="true" />{b.customer.countryCode} {b.customer.phone}</a> : null],
              ['Preferred contact', CONTACT_METHODS[b.customer.contactMethod]],
              ['Account', customer ? 'Registered customer' : 'Guest booking'],
            ]} />
            {customer?.flagged && <Badge tone="warn">Customer flagged</Badge>}
          </Panel>

          <Panel title="Driver & vehicle">
            {driver ? (
              <KV items={[
                ['Driver', driver.name],
                ['Phone', `${driver.countryCode || ''} ${driver.phone}`],
                ['Availability', <AvailabilityBadge key="a" value={driver.availability} />],
                ['Vehicle', vehicle ? `${vehicle.registration} · ${vehicleName(vehicle)}` : '—'],
                ['Category', vehicle ? categoryLabel(db, vehicle.category) : categoryLabel(db, b.vehicleCategory)],
                vehicle && ['Vehicle status', <VehicleStatusBadge key="v" value={vehicle.status} />],
              ]} />
            ) : (
              <p className="muted small mb-0">No driver assigned yet — operations handles dispatch.</p>
            )}
            <RouteLine booking={b} compact />
          </Panel>

          <Panel title="Linked tickets" flush actions={<Button size="sm" variant="outline" icon={TicketPlus} onClick={() => setTicketOpen(true)}>New</Button>}>
            {tickets.length ? (
              <ul className="list">
                {tickets.map((t) => (
                  <li key={t.id}>
                    <Link to={`${base}/tickets/${t.id}`} className="rr-list-item">
                      <span className="rr-main"><strong className="small">{t.reference}</strong> <span className="small">· {t.subject}</span></span>
                      <span className="cluster"><PriorityBadge value={t.priority} /><TicketStatusBadge value={t.status} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="panel-body">
                <p className="muted small mb-0">No tickets for this booking.</p>
                <div className="mt-2"><Button size="sm" variant="primary" icon={TicketPlus} onClick={() => setTicketOpen(true)}>Open ticket for this booking</Button></div>
              </div>
            )}
          </Panel>

          <Panel title="Customer rating">
            {rating ? (
              <div className="stack-sm">
                <div className="row"><Stars value={rating.score} /> <strong>{rating.score}/5</strong> {rating.flagged && <Badge tone="danger">Flagged</Badge>}</div>
                <p className="small mb-0">{rating.comment || <span className="muted">No comment left.</span>}</p>
                <div className="xs muted">{formatDateTime(rating.createdAt)}{rating.reviewOutcome ? ` · Outcome: ${REVIEW_OUTCOMES[rating.reviewOutcome] || rating.reviewOutcome}` : ''}</div>
                <div><Button size="sm" variant="ghost" to={`${base}/ratings`}>Review in Ratings & quality</Button></div>
              </div>
            ) : (
              <p className="muted small mb-0">{b.status === 'completed' ? 'The customer has not rated this trip.' : 'Ratings are available once the trip is completed.'}</p>
            )}
          </Panel>
        </aside>
      </div>

      {ticketOpen && <NewTicketModal open presetCustomerId={b.customerId || ''} presetBookingId={b.id} onClose={() => setTicketOpen(false)} />}
    </div>
  );
}
