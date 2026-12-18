import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, UserX, CalendarDays, Activity, UserCheck, Car, AlertTriangle, CheckCircle2, UserPlus } from 'lucide-react';
import { useDB, useNow, useCurrentUser, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, Stat, Button, Badge, EmptyState, Avatar, AvailabilityBadge, BookingStatusBadge, TripStatusBadge, DemoNotice,
} from '../../components/ui';
import { usePortalBase, AssignDialog } from '../../components/ops';
import { needsAttention } from '../../services/bookings';
import { hasPermission } from '../../services/settings';
import { formatTime, formatDateTime, formatRelative } from '../../utils/time';
import { isActiveTrip, isOpen, isTodayMel, routeSummary, HOUR_MS } from './shared';
import './dispatch.css';

export default function OpsOverview() {
  useTitle('Operations overview');
  const db = useDB();
  const now = useNow();
  const user = useCurrentUser();
  const base = usePortalBase();
  const canAssign = hasPermission(db, user, 'bookings.assign');
  const [assigning, setAssigning] = useState(null);

  const d = useMemo(() => {
    const emp = Object.fromEntries(db.employees.map((e) => [e.id, e]));
    const veh = Object.fromEntries(db.vehicles.map((v) => [v.id, v]));
    const pending = db.bookings.filter((b) => ['requested', 'under_review'].includes(b.status));
    const unassigned = db.bookings.filter((b) => b.status === 'confirmed' && !b.driverId && new Date(b.pickupAt).getTime() - now < 48 * HOUR_MS);
    const today = db.bookings.filter((b) => isTodayMel(b.pickupAt, now) && !['cancelled', 'rejected'].includes(b.status)).sort((a, b) => a.pickupAt.localeCompare(b.pickupAt));
    const active = db.bookings.filter(isActiveTrip);
    const activeDrivers = db.employees.filter((e) => e.role === 'driver' && e.status === 'active');
    const availDrivers = activeDrivers.filter((e) => e.availability === 'available');
    const availVehicles = db.vehicles.filter((v) => v.status === 'available');
    const attention = db.bookings.map((b) => ({ b, reason: needsAttention(db, b, now) })).filter((x) => x.reason).sort((a, b) => a.b.pickupAt.localeCompare(b.b.pickupAt));
    const roster = activeDrivers.map((dr) => {
      const mine = db.bookings.filter((b) => b.driverId === dr.id && isOpen(b)).sort((a, b) => a.pickupAt.localeCompare(b.pickupAt));
      const current = mine.find(isActiveTrip);
      const next = mine.find((b) => !isActiveTrip(b) && new Date(b.pickupAt).getTime() >= now - HOUR_MS);
      return { dr, current, next, todayCount: today.filter((b) => b.driverId === dr.id).length };
    });
    return { emp, veh, pending, unassigned, today, active, activeDrivers, availDrivers, availVehicles, attention, roster };
  }, [db, now]);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Operations overview"
        subtitle="Today's dispatch picture — requests to review, trips to assign and drivers on the road."
        actions={<Button variant="primary" to={`${base}/bookings`}>Booking queue</Button>}
      />

      <div className="ops-stats">
        <Stat label="New & pending" value={d.pending.length} meta="requested or under review" icon={Inbox} to={`${base}/bookings`} accent={d.pending.length > 0} />
        <Stat label="Unassigned" value={d.unassigned.length} meta="confirmed · next 48 h" icon={UserX} to={`${base}/bookings`} accent={d.unassigned.length > 0} />
        <Stat label="Today's trips" value={d.today.length} meta="Melbourne time" icon={CalendarDays} to={`${base}/schedule`} />
        <Stat label="Active trips" value={d.active.length} meta="from driver updates" icon={Activity} to={`${base}/active`} />
        <Stat label="Drivers available" value={d.availDrivers.length} meta={`of ${d.activeDrivers.length} active drivers`} icon={UserCheck} to={`${base}/resources`} />
        <Stat label="Vehicles available" value={d.availVehicles.length} meta={`of ${db.vehicles.length} in fleet`} icon={Car} to={`${base}/resources`} />
      </div>

      <div className="split">
        <div className="stack">
          <Panel title="Needs action" flush actions={<Badge tone={d.attention.length ? 'warn' : 'ok'}>{d.attention.length} item{d.attention.length === 1 ? '' : 's'}</Badge>}>
            {d.attention.length ? (
              <ul className="list">
                {d.attention.map(({ b, reason }) => (
                  <li key={b.id}>
                    <div className="ops-item">
                      <div className="ops-main">
                        <Link className="ops-ref mono" to={`${base}/bookings/${b.id}`}>{b.reference}</Link> <span className="small muted">· {b.customer.name}</span>
                        <div className="ops-meta">{formatDateTime(b.pickupAt)} ({formatRelative(b.pickupAt, now)}) · {routeSummary(b)}</div>
                      </div>
                      <div className="ops-actions">
                        <Badge tone={reason === 'Delayed pickup' || reason === 'No driver assigned' ? 'danger' : 'warn'}>{reason}</Badge>
                        {canAssign && !b.driverId && !['requested', 'under_review'].includes(b.status) && (
                          <Button size="sm" variant="primary" icon={UserPlus} onClick={() => setAssigning(b)}>Assign</Button>
                        )}
                        <Button size="sm" variant="ghost" to={`${base}/bookings/${b.id}`}>Review</Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={CheckCircle2} title="All clear">No bookings need action right now.</EmptyState>
            )}
          </Panel>

          <Panel title="Today's timeline" flush actions={<Button size="sm" variant="ghost" to={`${base}/schedule`}>Daily schedule</Button>}>
            {d.today.length ? (
              <ol className="list" aria-label="Today's pickups in time order">
                {d.today.map((b) => {
                  const past = b.status === 'completed';
                  const dr = d.emp[b.driverId];
                  const v = d.veh[b.vehicleId];
                  return (
                    <li key={b.id} className={past ? 'ops-past' : undefined}>
                      <div className="ops-item" style={{ alignItems: 'center' }}>
                        <div className="ops-time">{formatTime(b.pickupAt)}<small>{formatRelative(b.pickupAt, now)}</small></div>
                        <div className="ops-main">
                          <Link className="ops-ref mono" to={`${base}/bookings/${b.id}`}>{b.reference}</Link> <span className="small muted">· {b.customer.name} · {b.passengers} pax</span>
                          <div className="ops-meta">{routeSummary(b)}</div>
                          <div className="small">
                            {dr ? <span>{dr.name}{v ? ` · ${v.registration}` : ''}</span> : <span className="ops-unassigned"><AlertTriangle aria-hidden="true" /> Unassigned</span>}
                          </div>
                        </div>
                        <div className="ops-actions">
                          {b.driverId ? <TripStatusBadge value={b.tripStatus} /> : <BookingStatusBadge value={b.status} />}
                          {canAssign && !b.driverId && isOpen(b) && <Button size="sm" variant="primary" icon={UserPlus} onClick={() => setAssigning(b)}>Assign</Button>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyState icon={CalendarDays} title="No pickups today" />
            )}
          </Panel>
        </div>

        <Panel title="Driver roster" flush actions={<Button size="sm" variant="ghost" to={`${base}/resources`}>All resources</Button>}>
          {d.roster.length ? (
            <ul className="list">
              {d.roster.map(({ dr, current, next, todayCount }) => (
                <li key={dr.id}>
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    <Avatar name={dr.name} />
                    <div className="flex-1 stack-sm" style={{ gap: 2 }}>
                      <div className="row-between"><strong className="small">{dr.name}</strong><AvailabilityBadge value={dr.availability} /></div>
                      <div className="xs muted">{todayCount} trip{todayCount === 1 ? '' : 's'} today · {d.veh[dr.vehicleId]?.registration || 'no default vehicle'}</div>
                      {current && <div className="xs">Now: <Link to={`${base}/bookings/${current.id}`} className="mono">{current.reference}</Link> · <TripStatusBadge value={current.tripStatus} /></div>}
                      {next && <div className="xs muted">Next: <Link to={`${base}/bookings/${next.id}`} className="mono">{next.reference}</Link> at {formatDateTime(next.pickupAt)}</div>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No active drivers" />
          )}
        </Panel>
      </div>

      <DemoNotice>Sample data in this browser only. Trip progress comes from driver updates — not live tracking.</DemoNotice>
      {assigning && <AssignDialog open booking={db.bookings.find((x) => x.id === assigning.id) || assigning} onClose={() => setAssigning(null)} />}
    </div>
  );
}
