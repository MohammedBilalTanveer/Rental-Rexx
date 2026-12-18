import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock, Hourglass, CheckCircle2, Activity, Flag, Car, CarFront, Wrench, UserCheck, CalendarCheck2, AlarmClock,
  LifeBuoy, Plus, UserPlus, AlertTriangle, ArrowRight, Star, ScrollText,
} from 'lucide-react';
import {
  PageHeader, DemoNotice, Stat, Panel, Badge, BookingStatusBadge, TicketStatusBadge, PriorityBadge, EmptyState, Stars, Button,
} from '../../components/ui';
import { useDB, useCurrentUser, useNow, useTitle } from '../../hooks/useData';
import { needsAttention, punctuality } from '../../services/bookings';
import { BOOKING_STATUS_META, OPEN_BOOKING_STATUSES, OPEN_TICKET_STATUSES, ROLE_LABELS } from '../../data/constants';
import { formatTime, formatDateTime, formatRelative, isToday, melParts, formatLongDate } from '../../utils/time';
import './core/admin-core.css';

const greetingFor = (now) => {
  const h = melParts(now).h;
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

export default function AdminOverview() {
  useTitle('Admin overview');
  const db = useDB();
  const user = useCurrentUser();
  const now = useNow(60000);

  const data = useMemo(() => {
    const bk = db.bookings;
    const count = (pred) => bk.filter(pred).length;
    const drivers = db.employees.filter((e) => e.role === 'driver' && e.status === 'active');
    const upcomingDriverIds = new Set(
      bk.filter((b) => ['confirmed', 'driver_assigned'].includes(b.status) && b.driverId && new Date(b.pickupAt).getTime() > now - 3600000).map((b) => b.driverId)
    );
    const open = bk.filter((b) => OPEN_BOOKING_STATUSES.includes(b.status));
    const attention = open
      .map((b) => ({ b, reason: needsAttention(db, b, now) }))
      .filter((x) => x.reason)
      .sort((x, y) => x.b.pickupAt.localeCompare(y.b.pickupAt));
    const statusCounts = Object.keys(BOOKING_STATUS_META).map((s) => ({ status: s, n: count((b) => b.status === s) }));
    return {
      total: bk.length,
      pending: count((b) => ['requested', 'under_review'].includes(b.status)),
      confirmed: count((b) => ['confirmed', 'driver_assigned'].includes(b.status)),
      active: count((b) => b.status === 'in_progress'),
      completed: count((b) => b.status === 'completed'),
      vAvailable: db.vehicles.filter((v) => v.status === 'available').length,
      vAssigned: db.vehicles.filter((v) => v.status === 'assigned').length,
      vUnavailable: db.vehicles.filter((v) => v.status === 'in_service' || v.status === 'inactive').length,
      onDuty: drivers.filter((d) => d.availability && d.availability !== 'off_duty').length,
      driversTotal: drivers.length,
      withUpcoming: drivers.filter((d) => upcomingDriverIds.has(d.id)).length,
      delayed: open.filter((b) => punctuality(b, db.settings.gracePeriodMinutes, now).key === 'delayed').length,
      openTickets: db.tickets.filter((t) => OPEN_TICKET_STATUSES.includes(t.status)).length,
      escalated: db.tickets.filter((t) => t.escalated && OPEN_TICKET_STATUSES.includes(t.status)).length,
      attention,
      today: bk.filter((b) => isToday(b.pickupAt, now) && b.status !== 'rejected').sort((a, b) => a.pickupAt.localeCompare(b.pickupAt)),
      statusCounts,
      maxStatus: Math.max(1, ...statusCounts.map((x) => x.n)),
      activity: [...db.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10),
      tickets: db.tickets.filter((t) => OPEN_TICKET_STATUSES.includes(t.status)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4),
      ratings: [...db.ratings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3),
    };
  }, [db, now]);

  const driverName = (id) => db.employees.find((e) => e.id === id)?.name;
  const customerName = (id) => db.customers.find((c) => c.id === id)?.name || 'Customer';
  const firstName = user?.name?.split(' ')[0] || '';

  return (
    <div className="stack-lg">
      <div>
        <PageHeader
          title={<>{greetingFor(now)}{firstName ? `, ${firstName}` : ''}</>}
          subtitle={`Rentel Rexx operations at a glance · ${formatLongDate(now)} (Melbourne)`}
          actions={
            <>
              <Button variant="outline" to="/admin/bookings" icon={CalendarClock}>All bookings</Button>
              <Button variant="primary" to="/admin/bookings/new" icon={Plus}>New booking</Button>
            </>
          }
        />
        <DemoNotice />
      </div>

      <section aria-labelledby="ac-kpi-title">
        <h2 id="ac-kpi-title" className="sr-only">Key figures</h2>
        <h3 className="ac-stat-group-title">Bookings</h3>
        <div className="ac-stats">
          <Stat label="Total bookings" value={data.total} icon={CalendarClock} to="/admin/bookings" meta="All time (demo data)" />
          <Stat label="Pending review" value={data.pending} icon={Hourglass} to="/admin/bookings?status=requested" meta="Requested or under review" accent={data.pending > 0} />
          <Stat label="Confirmed" value={data.confirmed} icon={CalendarCheck2} to="/admin/bookings?status=confirmed" meta="Incl. driver assigned" />
          <Stat label="Active trips" value={data.active} icon={Activity} to="/admin/bookings?status=in_progress" meta="In progress now" />
          <Stat label="Completed" value={data.completed} icon={CheckCircle2} to="/admin/bookings?status=completed" />
          <Stat label="Delayed" value={data.delayed} icon={AlarmClock} meta="Open bookings past grace period" accent={data.delayed > 0} />
        </div>
        <h3 className="ac-stat-group-title">Fleet, drivers & support</h3>
        <div className="ac-stats">
          <Stat label="Vehicles available" value={data.vAvailable} icon={Car} to="/admin/fleet" />
          <Stat label="Vehicles assigned" value={data.vAssigned} icon={CarFront} to="/admin/fleet" />
          <Stat label="Unavailable" value={data.vUnavailable} icon={Wrench} to="/admin/fleet" meta="In service or inactive" />
          <Stat label="Drivers on duty" value={`${data.onDuty}/${data.driversTotal}`} icon={UserCheck} to="/admin/employees?role=driver" meta="Active, not off duty" />
          <Stat label="Drivers with upcoming trips" value={data.withUpcoming} icon={CalendarCheck2} to="/admin/employees?role=driver" />
          <Stat label="Open tickets" value={data.openTickets} icon={LifeBuoy} to="/admin/tickets" meta={data.escalated ? `${data.escalated} escalated` : 'None escalated'} />
        </div>
      </section>

      <div className="split">
        <div className="stack-lg" style={{ minWidth: 0 }}>
          <Panel
            title="Bookings requiring action"
            flush
            actions={<Badge tone={data.attention.length ? 'warn' : 'ok'}>{data.attention.length} open</Badge>}
            footer={<Link to="/admin/bookings" className="small strong">View all bookings →</Link>}
          >
            {data.attention.length ? (
              <ul className="list">
                {data.attention.slice(0, 8).map(({ b, reason }) => (
                  <li key={b.id}>
                    <Link to={`/admin/bookings/${b.id}`} className="ac-item">
                      <span className="ac-icon-dot warn"><AlertTriangle aria-hidden="true" /></span>
                      <span className="ac-item-main">
                        <span className="ac-item-title"><span className="mono">{b.reference}</span> · {b.customer.name}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>{formatDateTime(b.pickupAt)} ({formatRelative(b.pickupAt, now)}) · {b.pickup.address}</span>
                      </span>
                      <span className="ac-item-aside">
                        <Badge tone="warn">{reason}</Badge>
                        <BookingStatusBadge value={b.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={CheckCircle2} title="Nothing needs attention">All open bookings are reviewed, assigned and on schedule.</EmptyState>
            )}
          </Panel>

          <Panel title="Today’s trips" flush actions={<span className="small muted">{data.today.length} scheduled</span>}>
            {data.today.length ? (
              <ul className="list">
                {data.today.map((b) => (
                  <li key={b.id}>
                    <Link to={`/admin/bookings/${b.id}`} className="ac-item">
                      <span className="ac-time">{formatTime(b.pickupAt)}</span>
                      <span className="ac-item-main">
                        <span className="ac-item-title"><span className="mono">{b.reference}</span> · {b.customer.name}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>
                          {b.pickup.address} → {b.dropoff.address || (b.type === 'hourly' ? `Hourly hire · ${b.hours} h` : '—')}
                        </span>
                      </span>
                      <span className="ac-item-aside">
                        <BookingStatusBadge value={b.status} />
                        {b.driverId ? <span className="xs muted">{driverName(b.driverId)}</span> : <Badge tone="danger">Unassigned</Badge>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={CalendarClock} title="No trips today">There are no pickups scheduled for today (Melbourne time).</EmptyState>
            )}
          </Panel>

          <Panel title="Recent activity" flush footer={<Link to="/admin/activity" className="small strong">Open activity log →</Link>}>
            {data.activity.length ? (
              <ul className="list">
                {data.activity.map((a) => (
                  <li key={a.id}>
                    <div className="ac-item">
                      <span className="ac-icon-dot"><ScrollText aria-hidden="true" /></span>
                      <span className="ac-item-main">
                        <span className="ac-item-title" style={{ fontWeight: 500 }}>{a.summary}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>
                          {a.actor?.name || 'System'}{a.actor?.role && ROLE_LABELS[a.actor.role] ? ` · ${ROLE_LABELS[a.actor.role]}` : ''}
                        </span>
                      </span>
                      <span className="ac-item-aside"><time className="xs muted" dateTime={a.at} title={formatDateTime(a.at)}>{formatRelative(a.at, now)}</time></span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No activity yet" />
            )}
          </Panel>
        </div>

        <aside className="stack-lg" style={{ minWidth: 0 }} aria-label="Summary and shortcuts">
          <Panel title="Quick links">
            <div className="ac-quick">
              <Link to="/admin/bookings/new"><Plus aria-hidden="true" /><span>New booking<span className="small">Phone or email request</span></span></Link>
              <Link to="/admin/fleet?new=1"><Car aria-hidden="true" /><span>Add vehicle<span className="small">Register a fleet vehicle</span></span></Link>
              <Link to="/admin/employees?new=1"><UserPlus aria-hidden="true" /><span>Invite employee<span className="small">Create a staff account</span></span></Link>
            </div>
          </Panel>

          <Panel title="Bookings by status">
            <div className="ac-status-chart">
              {data.statusCounts.map(({ status, n }) => {
                const m = BOOKING_STATUS_META[status];
                return (
                  <Link key={status} to={`/admin/bookings?status=${status}`} className="hbar" aria-label={`${m.label}: ${n}`}>
                    <span className="truncate">{m.label}</span>
                    <span className="hbar-track"><span className={`hbar-fill ac-fill-${m.tone}`} style={{ width: `${(n / data.maxStatus) * 100}%`, display: 'block' }} /></span>
                    <span>{n}</span>
                  </Link>
                );
              })}
            </div>
            <p className="xs muted mt-4 mb-0">Counts from demo data stored in this browser.</p>
          </Panel>

          <Panel title="Support issues & feedback" flush footer={<div className="cluster"><Link to="/admin/tickets" className="small strong">Tickets →</Link><Link to="/admin/ratings" className="small strong">Ratings →</Link></div>}>
            {data.tickets.length || data.ratings.length ? (
              <ul className="list">
                {data.tickets.map((t) => (
                  <li key={t.id}>
                    <Link to={`/admin/tickets/${t.id}`} className="ac-item">
                      <span className="ac-icon-dot gold"><LifeBuoy aria-hidden="true" /></span>
                      <span className="ac-item-main">
                        <span className="ac-item-title">{t.subject}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>{t.reference} · {customerName(t.customerId)} · {formatRelative(t.updatedAt, now)}</span>
                        <span className="cluster mt-2">
                          <TicketStatusBadge value={t.status} />
                          <PriorityBadge value={t.priority} />
                          {t.escalated && <Badge tone="danger">Escalated</Badge>}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
                {data.ratings.map((r) => (
                  <li key={r.id}>
                    <Link to="/admin/ratings" className="ac-item">
                      <span className="ac-icon-dot"><Star aria-hidden="true" /></span>
                      <span className="ac-item-main">
                        <span className="ac-item-title"><Stars value={r.score} /> {r.flagged && <Badge tone="warn"><Flag size={12} aria-hidden="true" /> Flagged</Badge>}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>
                          {r.comment ? `“${r.comment}”` : 'No comment'} — {customerName(r.customerId)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={LifeBuoy} title="No open issues">Nothing waiting from customers.</EmptyState>
            )}
          </Panel>

          <p className="xs muted mb-0">
            <ArrowRight size={12} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-1px' }} /> Delayed counts compare driver-entered or sample GPS arrivals with the scheduled pickup and a {db.settings.gracePeriodMinutes}-minute grace period.
          </p>
        </aside>
      </div>
    </div>
  );
}
