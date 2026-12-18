import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, AlertTriangle, CalendarDays } from 'lucide-react';
import { useDB, useNow, useTitle } from '../../hooks/useData';
import { PageHeader, Panel, Button, Field, Input, Badge, EmptyState, AvailabilityBadge, BookingStatusBadge, Notice } from '../../components/ui';
import { usePortalBase } from '../../components/ops';
import { occupiedWindow } from '../../services/bookings';
import { BOOKING_STATUS_META } from '../../data/constants';
import { formatLongDate, formatTime, melToTs, toDateInput } from '../../utils/time';
import { routeSummary } from './shared';
import './dispatch.css';

const START_H = 5;
const END_H = 24;
const HOURS = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
const ROW_H = 30;

const shiftDate = (date, days) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};
const hourLabel = (h) => (h === 0 || h === 24 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`);

/** Greedy stacking so overlapping blocks in one lane sit on separate rows. */
function stack(items) {
  const rows = [];
  items.forEach((it) => {
    let r = rows.findIndex((end) => end <= it.w.start);
    if (r === -1) { r = rows.length; rows.push(0); }
    rows[r] = it.w.end;
    it.row = r;
  });
  return Math.max(1, rows.length);
}

export default function OpsSchedule() {
  useTitle('Daily schedule');
  const db = useDB();
  const now = useNow(60000);
  const base = usePortalBase();
  const today = toDateInput(now);
  const [date, setDate] = useState(today);

  const view = useMemo(() => {
    const [y, m, d] = date.split('-').map(Number);
    const ws = melToTs(y, m, d, START_H, 0);
    const we = melToTs(y, m, d, 23, 59) + 60000;
    const span = we - ws;
    const items = db.bookings
      .filter((b) => !['cancelled', 'rejected'].includes(b.status))
      .map((b) => ({ b, w: occupiedWindow(b) }))
      .filter(({ w, b }) => (w.start < we && w.end > ws) || toDateInput(b.pickupAt) === date)
      .sort((a, z) => a.w.start - z.w.start);
    // Conflicts: same driver or same vehicle with overlapping windows.
    const conflictIds = new Set();
    const conflictMsgs = [];
    items.forEach((a, i) => items.slice(i + 1).forEach((z) => {
      if (!(a.w.start < z.w.end && z.w.start < a.w.end)) return;
      const sameDriver = a.b.driverId && a.b.driverId === z.b.driverId;
      const sameVehicle = a.b.vehicleId && a.b.vehicleId === z.b.vehicleId;
      if (sameDriver || sameVehicle) {
        conflictIds.add(a.b.id); conflictIds.add(z.b.id);
        conflictMsgs.push({ a: a.b, z: z.b, kind: sameDriver ? 'driver' : 'vehicle' });
      }
    }));
    const drivers = db.employees.filter((e) => e.role === 'driver' && (e.status === 'active' || items.some((it) => it.b.driverId === e.id)));
    const lanes = [
      { id: 'unassigned', title: 'Unassigned', items: items.filter((it) => !it.b.driverId) },
      ...drivers.map((dr) => ({ id: dr.id, title: dr.name, driver: dr, items: items.filter((it) => it.b.driverId === dr.id) })),
    ].map((l) => ({ ...l, rows: stack(l.items) }));
    const pos = (w) => {
      const s = Math.max(w.start, ws);
      const e = Math.min(w.end, we);
      return { left: ((s - ws) / span) * 100, width: Math.max(((e - s) / span) * 100, 1.2), clippedStart: w.start < ws };
    };
    return { ws, we, span, items, lanes, conflictIds, conflictMsgs, pos };
  }, [db, date]);

  const nowPct = date === today && now >= view.ws && now <= view.we ? ((now - view.ws) / view.span) * 100 : null;
  const veh = Object.fromEntries(db.vehicles.map((v) => [v.id, v]));
  const total = view.items.length;
  const unassignedCount = view.lanes[0].items.length;

  const blockLabel = (b) => `${b.reference}, ${formatTime(b.pickupAt)}, ${b.customer.name}, ${routeSummary(b)}, ${BOOKING_STATUS_META[b.status]?.label}${view.conflictIds.has(b.id) ? ', scheduling conflict' : ''}`;

  return (
    <div className="stack-lg">
      <PageHeader title="Daily schedule" subtitle="Driver lanes for the selected Melbourne day. Blocks show the estimated occupied window, including a travel buffer before pickup." />

      <Panel flush>
        <div className="sched-bar">
          <Button size="sm" variant="outline" icon={ChevronLeft} onClick={() => setDate((x) => shiftDate(x, -1))} aria-label="Previous day" />
          <Button size="sm" variant={date === today ? 'primary' : 'outline'} onClick={() => setDate(today)}>Today</Button>
          <Button size="sm" variant="outline" icon={ChevronRight} onClick={() => setDate((x) => shiftDate(x, 1))} aria-label="Next day" />
          <Field label="Date"><Input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
          <div className="flex-1" />
          <div className="stack-sm" style={{ gap: 2, textAlign: 'right' }} aria-live="polite">
            <strong className="small">{formatLongDate(view.ws)}</strong>
            <span className="xs muted">{total} trip{total === 1 ? '' : 's'} · {unassignedCount} unassigned · {view.conflictIds.size ? `${view.conflictMsgs.length} conflict${view.conflictMsgs.length > 1 ? 's' : ''}` : 'no conflicts'}</span>
          </div>
        </div>
        <div className="sched-legend" aria-hidden="true">
          <span><i className="sched-swatch" style={{ background: 'var(--navy-700)' }} /> Assigned</span>
          <span><i className="sched-swatch" style={{ background: 'var(--white)', borderColor: 'var(--danger)', borderStyle: 'dashed' }} /> Confirmed, no driver</span>
          <span><i className="sched-swatch" style={{ background: 'var(--gold-100)', borderColor: 'var(--gold-500)', borderStyle: 'dashed' }} /> Pending request</span>
          <span><i className="sched-swatch" style={{ background: 'var(--warn)' }} /> In progress</span>
          <span><i className="sched-swatch" style={{ background: 'var(--ok)' }} /> Completed</span>
          <span><i className="sched-swatch" style={{ background: 'repeating-linear-gradient(135deg, rgba(169,60,51,.5) 0 3px, transparent 3px 6px)', borderColor: 'var(--danger)' }} /> Conflict</span>
        </div>

        {view.conflictMsgs.length > 0 && (
          <div className="panel-body" style={{ paddingBottom: 0 }}>
            <Notice tone="danger" title="Overlapping assignments:">
              <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                {view.conflictMsgs.map((c, i) => (
                  <li key={i} className="small">
                    <Link to={`${base}/bookings/${c.a.id}`}>{c.a.reference}</Link> and <Link to={`${base}/bookings/${c.z.id}`}>{c.z.reference}</Link> share the same {c.kind} ({formatTime(c.a.pickupAt)} / {formatTime(c.z.pickupAt)}).
                  </li>
                ))}
              </ul>
            </Notice>
          </div>
        )}

        {/* Desktop / tablet: horizontal lanes */}
        <div className="sched" role="region" aria-label="Driver schedule lanes" tabIndex={0}>
          <div className="sched-inner">
            <div className="sched-head" aria-hidden="true">
              <div className="sched-label"><span className="xs muted">Driver</span></div>
              <div className="sched-hours">
                {HOURS.map((h) => <span key={h} style={{ left: `${((h - START_H) / (END_H - START_H)) * 100}%` }}>{hourLabel(h)}</span>)}
              </div>
            </div>
            {view.lanes.map((lane) => (
              <div key={lane.id} className={`sched-lane${lane.id === 'unassigned' ? ' unassigned' : ''}`} role="group" aria-label={`${lane.title}: ${lane.items.length} trip${lane.items.length === 1 ? '' : 's'}`}>
                <div className="sched-label">
                  <strong>{lane.id === 'unassigned' ? <span className="ops-unassigned"><AlertTriangle aria-hidden="true" /> Unassigned</span> : lane.title}</strong>
                  {lane.driver ? <AvailabilityBadge value={lane.driver.availability} /> : <span className="xs muted">{lane.items.length} awaiting driver</span>}
                </div>
                <div className="sched-track" style={{ height: lane.rows * ROW_H + 10 }}>
                  {nowPct !== null && <div className="sched-now" style={{ left: `${nowPct}%` }} />}
                  {lane.items.map(({ b, w, row }) => {
                    const p = view.pos(w);
                    const bufPct = p.clippedStart ? 0 : Math.min(100, ((30 * 60000) / (Math.min(w.end, view.we) - Math.max(w.start, view.ws))) * 100);
                    return (
                      <Link
                        key={b.id}
                        to={`${base}/bookings/${b.id}`}
                        className={`sched-block s-${b.status}${view.conflictIds.has(b.id) ? ' conflict' : ''}`}
                        style={{ left: `${p.left}%`, width: `${p.width}%`, top: 5 + row * ROW_H }}
                        aria-label={blockLabel(b)}
                        title={`${b.reference} · pickup ${formatTime(b.pickupAt)} · ${b.customer.name} · ${routeSummary(b)}${b.vehicleId ? ` · ${veh[b.vehicleId]?.registration}` : ''}`}
                      >
                        <i className="buf" style={{ width: `${bufPct}%` }} />
                        <strong>{formatTime(b.pickupAt)}</strong>
                        <span>{b.reference} · {b.customer.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile fallback: grouped list */}
        <div className="sched-mobile">
          {total === 0 ? (
            <EmptyState icon={CalendarDays} title="No trips on this day" />
          ) : (
            view.lanes.filter((l) => l.items.length).map((lane) => (
              <section key={lane.id} aria-label={lane.title}>
                <div className="sched-group-title">
                  <strong>{lane.id === 'unassigned' ? <span className="ops-unassigned"><AlertTriangle aria-hidden="true" /> Unassigned</span> : lane.title}</strong>
                  {lane.driver ? <AvailabilityBadge value={lane.driver.availability} /> : <Badge tone="danger">{lane.items.length} to assign</Badge>}
                </div>
                <ul className="list">
                  {lane.items.map(({ b }) => (
                    <li key={b.id} className={view.conflictIds.has(b.id) ? 'conflict' : undefined}>
                      <Link to={`${base}/bookings/${b.id}`} className="list-link" style={{ alignItems: 'flex-start' }}>
                        <span className="ops-time">{formatTime(b.pickupAt)}</span>
                        <span className="flex-1">
                          <span className="mono strong small">{b.reference}</span> <span className="small muted">· {b.customer.name}</span>
                          <span className="xs muted" style={{ display: 'block' }}>{routeSummary(b)}{b.vehicleId ? ` · ${veh[b.vehicleId]?.registration}` : ''}</span>
                          <span className="cluster mt-2"><BookingStatusBadge value={b.status} />{view.conflictIds.has(b.id) && <Badge tone="danger">Conflict</Badge>}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
        {total === 0 && <div className="sched-desktop-empty"><EmptyState icon={CalendarDays} title="No trips on this day">Choose another date or check the booking queue.</EmptyState></div>}
        <div className="panel-foot"><span className="xs muted">Windows are estimates (30 min travel buffer before pickup, typical trip duration after) used for indicative conflict checks only. Times are Melbourne time.</span></div>
      </Panel>
    </div>
  );
}
