import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, AlarmClock, Ticket, CheckCircle2, Star, AlertTriangle, MessageSquareWarning } from 'lucide-react';
import { useDB, useNow, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, Stat, EmptyState, Badge, Stars, PunctualityBadge, PriorityBadge, TicketStatusBadge, Button, DemoNotice,
} from '../../components/ui';
import { usePortalBase } from '../../components/ops';
import { punctuality, needsAttention } from '../../services/bookings';
import { ratingSummary } from '../../services/reports';
import { OPEN_BOOKING_STATUSES, OPEN_TICKET_STATUSES } from '../../data/constants';
import { formatDateTime, formatTime, formatRelative, toDateInput } from '../../utils/time';
import { useLookups, ticketCustomer, PRIORITY_ORDER, DAY_MS, sourceLabel } from './shared';
import './support.css';

const MIN = 60000;

export default function SupportOverview() {
  useTitle('Support overview');
  const db = useDB();
  const now = useNow();
  const base = usePortalBase();
  const L = useLookups(db);
  const grace = db.settings.gracePeriodMinutes;

  const data = useMemo(() => {
    const today = toDateInput(now);
    const todays = db.bookings.filter((b) => toDateInput(b.pickupAt) === today && !['cancelled', 'rejected'].includes(b.status));
    const relevant = db.bookings.filter((b) => toDateInput(b.pickupAt) === today || OPEN_BOOKING_STATUSES.includes(b.status));
    const withP = relevant.map((b) => ({ b, p: punctuality(b, grace, now) }));
    const delayed = withP.filter((x) => x.p.key === 'delayed');
    // Potentially late: open, due within 30 minutes, driver not yet en route/arrived.
    const atRisk = withP.filter(({ b, p }) => {
      const t = new Date(b.pickupAt).getTime();
      return p.key === 'pending' && OPEN_BOOKING_STATUSES.includes(b.status) && t - now <= 30 * MIN && t >= now - grace * MIN
        && !['en_route', 'arrived', 'picked_up', 'started'].includes(b.tripStatus);
    });
    const late = [...delayed.map((x) => ({ ...x, risk: false })), ...atRisk.map((x) => ({ ...x, risk: true }))]
      .sort((a, b) => a.b.pickupAt.localeCompare(b.b.pickupAt));
    const attention = db.bookings
      .map((b) => ({ b, reason: needsAttention(db, b, now) }))
      .filter((x) => x.reason)
      .sort((a, b) => a.b.pickupAt.localeCompare(b.b.pickupAt));
    const openTickets = db.tickets.filter((t) => OPEN_TICKET_STATUSES.includes(t.status))
      .sort((a, b) => (PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]) || a.createdAt.localeCompare(b.createdAt));
    const resolved7 = db.tickets.filter((t) => ['resolved', 'closed'].includes(t.status) && now - new Date(t.updatedAt).getTime() <= 7 * DAY_MS);
    const rs = ratingSummary(db.ratings);
    const feedback = [...db.ratings].sort((a, b) => (a.score - b.score) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    return { todays, delayed, late, attention, openTickets, resolved7, rs, feedback };
  }, [db, now, grace]);

  const bookingLink = (b) => `${base}/bookings/${b.id}`;

  return (
    <div className="stack-lg">
      <PageHeader
        title="Support overview"
        subtitle="Service quality at a glance — punctuality, open complaints and customer feedback."
        actions={<Button to={`${base}/tickets`} variant="primary" icon={Ticket}>Ticket inbox</Button>}
      />

      <div className="rr-stats" role="list" aria-label="Key figures">
        <div role="listitem"><Stat label="Today's bookings" value={data.todays.length} meta="excludes cancelled" icon={CalendarClock} to={`${base}/bookings`} /></div>
        <div role="listitem"><Stat label="Delayed pickups" value={data.delayed.length} meta="today or still open" icon={AlarmClock} to={`${base}/bookings`} accent={data.delayed.length > 0} /></div>
        <div role="listitem"><Stat label="Open tickets" value={data.openTickets.length} meta={`${data.openTickets.filter((t) => t.escalated).length} escalated`} icon={Ticket} to={`${base}/tickets`} /></div>
        <div role="listitem"><Stat label="Resolved (7 days)" value={data.resolved7.length} meta="resolved or closed" icon={CheckCircle2} /></div>
        <div role="listitem"><Stat label="Average rating" value={data.rs.avg ?? '—'} meta={`${data.rs.count} rating${data.rs.count === 1 ? '' : 's'} · ${data.rs.flagged} flagged`} icon={Star} to={`${base}/ratings`} /></div>
        <div role="listitem"><Stat label="Needs attention" value={data.attention.length} meta="open bookings" icon={AlertTriangle} accent={data.attention.length > 0} /></div>
      </div>

      <div className="split-even">
        <Panel
          title="Late or potentially late pickups"
          flush
          footer={<span className="xs muted">Arrival times are driver-entered or from sample GPS data — not live tracking. Grace period: {grace} min.</span>}
        >
          {data.late.length ? (
            <ul className="list">
              {data.late.map(({ b, p, risk }) => (
                <li key={b.id}>
                  <div className="rr-list-item">
                    <div className="rr-main">
                      <Link className="rr-ref" to={bookingLink(b)}>{b.reference}</Link> <span className="small muted">· {b.customer.name}</span>
                      <div className="rr-meta">
                        Scheduled {formatTime(b.pickupAt)} · Recorded {p.source ? `${formatTime(b.arrivedAt || b.gpsArrivalAt)} (${sourceLabel(p.source)})` : 'no arrival yet'}
                      </div>
                      <div className="rr-meta">{L.emp[b.driverId]?.name || 'No driver assigned'}{b.reports?.length ? ` · ${b.reports.length} driver report${b.reports.length > 1 ? 's' : ''}` : ''}</div>
                    </div>
                    {risk ? <Badge tone="warn">At risk · due {formatRelative(b.pickupAt, now)}</Badge> : <PunctualityBadge value={p.key} minutes={p.minutes} overdue={p.overdue} />}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CheckCircle2} title="No late pickups right now">Delayed or at-risk pickups appear here automatically.</EmptyState>
          )}
        </Panel>

        <Panel title="Bookings requiring attention" flush actions={<Button size="sm" variant="ghost" to={`${base}/bookings`}>All bookings</Button>}>
          {data.attention.length ? (
            <ul className="list">
              {data.attention.slice(0, 8).map(({ b, reason }) => (
                <li key={b.id}>
                  <div className="rr-list-item">
                    <div className="rr-main">
                      <Link className="rr-ref" to={bookingLink(b)}>{b.reference}</Link> <span className="small muted">· {b.customer.name}</span>
                      <div className="rr-meta">{formatDateTime(b.pickupAt)} · {b.pickup.address}</div>
                    </div>
                    <Badge tone={reason === 'Delayed pickup' ? 'danger' : 'warn'}>{reason}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nothing needs attention">Open bookings are on track.</EmptyState>
          )}
        </Panel>

        <Panel title="Recent feedback" flush actions={<Button size="sm" variant="ghost" to={`${base}/ratings`}>Ratings & quality</Button>}>
          {data.feedback.length ? (
            <ul className="list">
              {data.feedback.map((r) => {
                const b = L.bk[r.bookingId];
                return (
                  <li key={r.id}>
                    <div className="rr-list-item">
                      <div className="rr-main">
                        <div className="row" style={{ gap: 8 }}><Stars value={r.score} /> {r.flagged && <Badge tone="danger">Flagged</Badge>}</div>
                        <div className="small">{r.comment || <span className="muted">No comment left.</span>}</div>
                        <div className="rr-meta">
                          {b ? <Link to={bookingLink(b)}>{b.reference}</Link> : 'Booking removed'} · {L.emp[r.driverId]?.name || 'Driver —'} · {formatRelative(r.createdAt, now)}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={Star} title="No ratings yet" />
          )}
        </Panel>

        <Panel title="Unresolved complaints" flush actions={<Button size="sm" variant="ghost" to={`${base}/tickets`}>Open inbox</Button>}>
          {data.openTickets.length ? (
            <ul className="list">
              {data.openTickets.slice(0, 8).map((t) => (
                <li key={t.id}>
                  <div className="rr-list-item">
                    <div className="rr-main">
                      <Link className="rr-ref" to={`${base}/tickets/${t.id}`}>{t.reference} · {t.subject}</Link>
                      <div className="rr-meta">{ticketCustomer(db, t).name} · {L.emp[t.assigneeId]?.name || 'Unassigned'} · opened {formatRelative(t.createdAt, now)}</div>
                    </div>
                    <div className="cluster">
                      {t.escalated && <Badge tone="danger"><MessageSquareWarning size={12} aria-hidden="true" /> Escalated</Badge>}
                      <PriorityBadge value={t.priority} />
                      <TicketStatusBadge value={t.status} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CheckCircle2} title="No open tickets">All complaints are resolved.</EmptyState>
          )}
        </Panel>
      </div>
      <DemoNotice>Sample data stored in this browser only. Punctuality uses driver-entered times or sample GPS data, never live tracking.</DemoNotice>
    </div>
  );
}
