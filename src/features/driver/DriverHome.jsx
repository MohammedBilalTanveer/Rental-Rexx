import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Car, CalendarDays, CalendarClock, Activity, CheckCircle2, Bell, Phone, ArrowRight, BellRing, Eye } from 'lucide-react';
import { Panel, Stat, EmptyState, TripStatusBadge, Button, Notice, useToast } from '../../components/ui';
import { RouteLine, TripMeta } from '../../components/ops';
import { useAction, useNow, useTitle } from '../../hooks/useData';
import { setAvailability } from '../../services/people';
import { notificationsFor } from '../../services/support';
import { vehicleName } from '../../services/fleet';
import { actorOf } from '../../services/core';
import { AVAILABILITY_META } from '../../data/constants';
import { formatDate, formatTime, formatRelative, isToday, melParts } from '../../utils/time';
import { useDriverData, TripTile, NextStepButton, passengerName, isOpenTrip } from './shared';

export default function DriverHome() {
  useTitle('Driver — today');
  const now = useNow(30000);
  const toast = useToast();
  const { db, user, todays, upcoming, active, completed, newAssignments, current, vehicle } = useDriverData(now);
  const notes = useMemo(() => (user ? notificationsFor(db, user.id).slice(0, 4) : []), [db, user]);
  const [setAvail, availState] = useAction((v) => setAvailability(user.id, v, actorOf(user)), {
    toast, success: (e) => `Status set to ${AVAILABILITY_META[e.availability]?.label || 'updated'}.`,
  });
  if (!user) return null;

  const isDriver = user.role === 'driver';
  const completedToday = completed.filter((b) => isToday(b.completedAt || b.pickupAt, now)).length;
  const hour = melParts(now).h;
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const todayOpen = todays.filter((b) => isOpenTrip(b) && b.id !== current?.id);
  const todayOther = todays.filter((b) => !isOpenTrip(b));

  return (
    <div className="drv">
      {!isDriver && (
        <Notice tone="info" icon={Eye} title="Driver portal preview.">
          You are viewing this portal as {user.name}. It shows only trips assigned to your own account, so it may be empty.
        </Notice>
      )}

      <section className="drv-welcome" aria-labelledby="drv-hello">
        <div>
          <span className="eyebrow">{formatDate(now)}</span>
          <h1 id="drv-hello">{greet}, {user.name.split(' ')[0]}.</h1>
          <div className="cluster mt-2">
            {vehicle ? (
              <span className="drv-vehicle-chip"><Car aria-hidden="true" /> <span className="mono">{vehicle.registration}</span> · {vehicleName(vehicle)}</span>
            ) : (
              <span className="drv-vehicle-chip"><Car aria-hidden="true" /> No vehicle assigned</span>
            )}
          </div>
        </div>
        {isDriver && (
          <fieldset className="avail" disabled={availState.loading}>
            <legend>My status</legend>
            {Object.entries(AVAILABILITY_META).map(([k, m]) => (
              <label key={k}>
                <input type="radio" name="availability" value={k} checked={user.availability === k} onChange={() => setAvail(k)} />
                {m.label}
              </label>
            ))}
          </fieldset>
        )}
      </section>

      <div className="drv-stats">
        <Stat label="Today" value={todays.length} meta="trips scheduled" icon={CalendarDays} to="/driver/trips?tab=today" />
        <Stat label="Upcoming" value={upcoming.length} meta="after today" icon={CalendarClock} to="/driver/trips?tab=upcoming" />
        <Stat label="Active" value={active.length} meta="in progress" icon={Activity} to="/driver/trips?tab=active" accent={active.length > 0} />
        <Stat label="Done today" value={completedToday} meta="completed" icon={CheckCircle2} to="/driver/trips?tab=completed" />
      </div>

      {newAssignments.length > 0 && (
        <Panel title={<h2 className="row" style={{ gap: 8 }}><BellRing size={18} aria-hidden="true" style={{ color: 'var(--gold-600)' }} /> New assignments to acknowledge ({newAssignments.length})</h2>}>
          <ul className="trip-list">
            {newAssignments.map((b) => (
              <li key={b.id} className="stack-sm">
                <TripTile booking={b} highlight />
                <NextStepButton booking={b} size={undefined} />
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <section aria-label="Current or next trip">
        {current ? (
          <div className="drv-hero">
            <div className="drv-hero-head">
              <span className="eyebrow">{active.some((b) => b.id === current.id) ? 'Current trip' : 'Next trip'}</span>
              <TripStatusBadge value={current.tripStatus} />
            </div>
            <div className="drv-hero-body">
              <div className="row-between">
                <div className="drv-time">
                  {formatTime(current.pickupAt)}
                  <small>{isToday(current.pickupAt, now) ? 'today' : formatDate(current.pickupAt)} · {formatRelative(current.pickupAt, now)}</small>
                </div>
                <span className="mono small muted">{current.reference}</span>
              </div>
              <RouteLine booking={current} />
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <strong>{passengerName(current)}</strong>
                {current.customer?.phone && (
                  <a href={`tel:${(current.customer.countryCode || '') + current.customer.phone.replace(/\s/g, '')}`} className="small row" style={{ gap: 4, textDecoration: 'underline' }}>
                    <Phone size={14} aria-hidden="true" /> Call passenger
                  </a>
                )}
              </div>
              <TripMeta booking={current} />
              <div className="drv-hero-actions">
                <NextStepButton booking={current} />
                <Button variant="outline" size="lg" to={`/driver/trips/${current.id}`} iconRight={ArrowRight}>Trip details</Button>
              </div>
            </div>
          </div>
        ) : (
          <Panel>
            <EmptyState icon={Car} title="No trips assigned right now">
              New assignments from dispatch will appear here. You’ll also get a notification.
            </EmptyState>
          </Panel>
        )}
      </section>

      <Panel title="Today’s trips" actions={<Button size="sm" variant="ghost" to="/driver/trips?tab=today">All</Button>}>
        {todayOpen.length || todayOther.length ? (
          <ul className="trip-list">
            {[...todayOpen, ...todayOther].map((b) => <li key={b.id}><TripTile booking={b} /></li>)}
          </ul>
        ) : (
          <p className="muted small mb-0">{current && isToday(current.pickupAt, now) ? 'No other trips today.' : 'No trips scheduled for today.'}</p>
        )}
      </Panel>

      <Panel title="Upcoming assignments" actions={upcoming.length > 0 && <Button size="sm" variant="ghost" to="/driver/trips?tab=upcoming">All</Button>}>
        {upcoming.length ? (
          <ul className="trip-list">
            {upcoming.slice(0, 5).map((b) => <li key={b.id}><TripTile booking={b} /></li>)}
          </ul>
        ) : (
          <p className="muted small mb-0">No upcoming assignments after today.</p>
        )}
      </Panel>

      <Panel title="Recent notifications" flush actions={<Button size="sm" variant="ghost" to="/driver/notifications">All</Button>}>
        {notes.length ? (
          <ul className="list">
            {notes.map((n) => (
              <li key={n.id}>
                <Link to={n.link || '/driver/notifications'} className="list-link" style={{ alignItems: 'flex-start', minHeight: 44 }}>
                  <Bell size={16} aria-hidden="true" style={{ color: n.read ? 'var(--subtle)' : 'var(--gold-600)', marginTop: 3, flexShrink: 0 }} />
                  <span className="flex-1">
                    <span className={`small ${n.read ? '' : 'strong'}`} style={{ display: 'block' }}>{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span>
                    <span className="xs muted" style={{ display: 'block' }}>{n.body}</span>
                    <span className="xs subtle">{formatRelative(n.at, now)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small panel-body mb-0">No notifications yet.</p>
        )}
      </Panel>
    </div>
  );
}
