import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { PageHeader, Panel, Button, Field, Select, Input, Notice, DemoNotice, BookingStatusBadge, Badge, Stars, EmptyState, Stat } from '../../components/ui';
import { useDB, useNow, useTitle } from '../../hooks/useData';
import {
  inRange, bookingVolumeByDay, statusCounts, driverPunctuality, vehicleUtilisation, ratingSummary, ticketSummary,
} from '../../services/reports';
import { vehicleName } from '../../services/fleet';
import { BOOKING_STATUS_META, TICKET_CATEGORIES } from '../../data/constants';
import { toDateInput, formatDateShort } from '../../utils/time';
import { exportCsv, pct, DAY_MS } from './ops/shared';
import './ops/admin-ops.css';

const PRESETS = { '7': 'Last 7 days', '30': 'Last 30 days', month: 'This month', custom: 'Custom range' };
const MAX_DAYS = 366;

function ExportBtn({ onClick, disabled }) {
  return <Button size="sm" variant="outline" icon={Download} onClick={onClick} disabled={disabled}>Export CSV</Button>;
}

export default function AdminReports() {
  useTitle('Reports');
  const db = useDB();
  const now = useNow(300000);
  const today = toDateInput(now);
  const [preset, setPreset] = useState('30');
  const [custom, setCustom] = useState({ from: toDateInput(now - 13 * DAY_MS), to: today });
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');

  const range = useMemo(() => {
    if (preset === '7') return { from: toDateInput(now - 6 * DAY_MS), to: today };
    if (preset === '30') return { from: toDateInput(now - 29 * DAY_MS), to: today };
    if (preset === 'month') return { from: `${today.slice(0, 8)}01`, to: today };
    return custom;
  }, [preset, custom, now, today]);

  const rangeError = !range.from || !range.to ? 'Choose both dates.'
    : range.from > range.to ? 'The start date must be on or before the end date.'
      : (new Date(range.to) - new Date(range.from)) / DAY_MS > MAX_DAYS ? 'Choose a range of one year or less.' : '';

  const drivers = db.employees.filter((e) => e.role === 'driver');
  const data = useMemo(() => {
    if (rangeError) return null;
    const bookings = db.bookings.filter((b) => inRange(b.pickupAt, range.from, range.to)
      && (!driverId || b.driverId === driverId) && (!vehicleId || b.vehicleId === vehicleId));
    const ids = new Set(bookings.map((b) => b.id));
    let days = bookingVolumeByDay(db, range.from, range.to, { driverId, vehicleId });
    if (days.length > 31) {
      // Group into weeks so the chart stays readable.
      const weeks = [];
      for (let i = 0; i < days.length; i += 7) {
        const chunk = days.slice(i, i + 7);
        weeks.push({
          date: chunk[0].date, label: `w/c ${chunk[0].label}`,
          total: chunk.reduce((s, d) => s + d.total, 0), completed: chunk.reduce((s, d) => s + d.completed, 0), cancelled: chunk.reduce((s, d) => s + d.cancelled, 0),
        });
      }
      days = weeks;
    }
    const sc = statusCounts(bookings);
    const completed = sc.completed || 0;
    const cancelled = (sc.cancelled || 0) + (sc.rejected || 0);
    const punct = driverPunctuality(db, bookings).filter((r) => !driverId || r.driver.id === driverId)
      .sort((a, b) => a.driver.name.localeCompare(b.driver.name));
    const util = vehicleUtilisation(db, bookings).filter((r) => !vehicleId || r.vehicle.id === vehicleId)
      .sort((a, b) => a.vehicle.registration.localeCompare(b.vehicle.registration));
    const ratings = db.ratings.filter((r) => ids.has(r.bookingId));
    const tickets = db.tickets.filter((t) => (driverId || vehicleId ? t.bookingId && ids.has(t.bookingId) : inRange(t.createdAt, range.from, range.to)));
    return { bookings, days, sc, completed, cancelled, open: bookings.length - completed - cancelled, punct, util, rs: ratingSummary(ratings), ratings, ts: ticketSummary(tickets), tickets };
  }, [db, range, driverId, vehicleId, rangeError]);

  const rangeLabel = `${formatDateShort(`${range.from}T12:00:00Z`)} – ${formatDateShort(`${range.to}T12:00:00Z`)}`;
  const filterSlug = `${range.from}_to_${range.to}`;

  return (
    <div className="stack-lg">
      <PageHeader title="Reports" subtitle="Booking volumes, service quality and fleet use across Rentel Rexx operations." />
      <DemoNotice>Figures are derived from sample demo data stored in this browser. They are not Rentel Rexx business results.</DemoNotice>

      <Panel flush>
        <div className="toolbar" aria-label="Report filters" role="group">
          <Field label="Date range">
            <Select value={preset} onChange={(e) => setPreset(e.target.value)} options={PRESETS} />
          </Field>
          {preset === 'custom' && (
            <>
              <Field label="From"><Input type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} /></Field>
              <Field label="To"><Input type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} /></Field>
            </>
          )}
          <Field label="Driver">
            <Select value={driverId} onChange={(e) => setDriverId(e.target.value)} placeholder="All drivers" options={drivers.map((d) => ({ value: d.id, label: d.name }))} />
          </Field>
          <Field label="Vehicle">
            <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} placeholder="All vehicles" options={db.vehicles.map((v) => ({ value: v.id, label: `${v.registration} · ${vehicleName(v)}` }))} />
          </Field>
        </div>
        <div className="ao-resultbar"><span className="small muted">Pickup dates {rangeError ? '—' : rangeLabel} (Melbourne time){data ? ` · ${data.bookings.length} bookings` : ''}</span></div>
      </Panel>

      {rangeError ? <Notice tone="warn">{rangeError}</Notice> : (
        <>
          <div className="grid-4">
            <Stat label="Bookings" value={data.bookings.length} meta={rangeLabel} />
            <Stat label="Completed" value={data.completed} meta={`${pct(data.completed, data.bookings.length)}% of bookings`} />
            <Stat label="Cancelled / rejected" value={data.cancelled} meta={`${pct(data.cancelled, data.bookings.length)}% of bookings`} />
            <Stat label="Average rating" value={data.rs.avg ?? '—'} meta={`${data.rs.count} rating${data.rs.count === 1 ? '' : 's'}`} />
          </div>

          <Panel title="Booking volumes" actions={<ExportBtn disabled={!data.days.length} onClick={() => exportCsv(`booking-volumes-${filterSlug}`, data.days, [
            { label: 'Date', value: 'date' }, { label: 'Total', value: 'total' }, { label: 'Completed', value: 'completed' }, { label: 'Cancelled/rejected', value: 'cancelled' },
          ])} />}>
            <VolumeChart days={data.days} />
          </Panel>

          <div className="split-even">
            <Panel title="Completed vs cancelled" actions={<ExportBtn onClick={() => exportCsv(`completion-${filterSlug}`, [
              { k: 'Completed', n: data.completed }, { k: 'Cancelled or rejected', n: data.cancelled }, { k: 'Open / upcoming', n: data.open },
            ], [{ label: 'Outcome', value: 'k' }, { label: 'Bookings', value: 'n' }, { label: 'Percent', value: (r) => `${pct(r.n, data.bookings.length)}%` }])} />}>
              {!data.bookings.length ? <EmptyState title="No bookings in this range" /> : (
                <div className="stack-sm">
                  <HBar label="Completed" value={data.completed} max={data.bookings.length} suffix={`${pct(data.completed, data.bookings.length)}%`} tone="ok" />
                  <HBar label="Cancelled / rejected" value={data.cancelled} max={data.bookings.length} suffix={`${pct(data.cancelled, data.bookings.length)}%`} tone="neutral" />
                  <HBar label="Open / upcoming" value={data.open} max={data.bookings.length} suffix={`${pct(data.open, data.bookings.length)}%`} tone="navy" />
                </div>
              )}
            </Panel>

            <Panel title="Status breakdown" actions={<ExportBtn onClick={() => exportCsv(`status-breakdown-${filterSlug}`, Object.keys(BOOKING_STATUS_META).map((s) => ({ s, n: data.sc[s] || 0 })), [
              { label: 'Status', value: (r) => BOOKING_STATUS_META[r.s].label }, { label: 'Bookings', value: 'n' },
            ])} />}>
              {!data.bookings.length ? <EmptyState title="No bookings in this range" /> : (
                <ul className="ao-status-list">
                  {Object.keys(BOOKING_STATUS_META).map((s) => (
                    <li key={s}>
                      <BookingStatusBadge value={s} />
                      <span className="hbar-track flex-1"><span className="hbar-fill" style={{ width: `${pct(data.sc[s] || 0, data.bookings.length)}%`, display: 'block' }} /></span>
                      <strong className="small">{data.sc[s] || 0}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel title="Driver punctuality" flush actions={<ExportBtn onClick={() => exportCsv(`driver-punctuality-${filterSlug}`, data.punct, [
            { label: 'Driver', value: (r) => r.driver.name }, { label: 'Trips with arrival data', value: 'trips' }, { label: 'Early', value: 'early' },
            { label: 'On time', value: 'on_time' }, { label: 'Delayed', value: 'delayed' }, { label: 'Not recorded', value: 'not_recorded' },
            { label: 'On-time %', value: (r) => (r.onTimeRate === null ? '' : r.onTimeRate) }, { label: 'Average rating', value: (r) => r.avgRating ?? '' },
            { label: 'Ratings', value: 'ratingCount' }, { label: 'Small sample', value: (r) => (r.smallSample ? 'yes' : 'no') },
          ])} />}>
            <div className="ao-pad">
              <Notice tone="info">
                Listed alphabetically — not a ranking. Punctuality compares the driver-recorded arrival with the booked pickup time using a {db.settings.gracePeriodMinutes}-minute grace period.
                Fewer than 5 measured trips is a small sample and should not be used to judge performance.
              </Notice>
            </div>
            <div className="table-wrap">
              <table className="table responsive">
                <caption className="sr-only">Driver punctuality for the selected range</caption>
                <thead><tr><th scope="col">Driver</th><th scope="col">Trips</th><th scope="col">Early</th><th scope="col">On time</th><th scope="col">Delayed</th><th scope="col">Not recorded</th><th scope="col">On-time %</th><th scope="col">Avg rating</th></tr></thead>
                <tbody>
                  {data.punct.map((r) => (
                    <tr key={r.driver.id}>
                      <td data-label="Driver"><span className="cell-main">{r.driver.name}</span>{r.driver.status !== 'active' && <span className="cell-sub"> · {r.driver.status}</span>}</td>
                      <td data-label="Trips">{r.trips}</td>
                      <td data-label="Early">{r.early}</td>
                      <td data-label="On time">{r.on_time}</td>
                      <td data-label="Delayed">{r.delayed}</td>
                      <td data-label="Not recorded">{r.not_recorded}</td>
                      <td data-label="On-time %">
                        <span className="cluster" style={{ gap: 6, justifyContent: 'inherit' }}>
                          {r.onTimeRate === null ? '—' : `${r.onTimeRate}%`}
                          {r.smallSample && <Badge tone="neutral" noDot title="Fewer than 5 measured trips">Small sample</Badge>}
                        </span>
                      </td>
                      <td data-label="Avg rating">{r.avgRating === null ? '—' : `${r.avgRating} (${r.ratingCount})`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="split-even">
            <Panel title="Vehicle utilisation" actions={<ExportBtn onClick={() => exportCsv(`vehicle-utilisation-${filterSlug}`, data.util, [
              { label: 'Registration', value: (r) => r.vehicle.registration }, { label: 'Vehicle', value: (r) => vehicleName(r.vehicle) },
              { label: 'Trips', value: 'trips' }, { label: 'Estimated hours', value: 'hours' },
            ])} />}>
              {!data.util.length ? <EmptyState title="No vehicles" /> : (
                <div className="stack-sm">
                  {data.util.map((r) => (
                    <HBar key={r.vehicle.id} label={<span><strong>{r.vehicle.registration}</strong> <span className="xs muted">{r.trips} trip{r.trips === 1 ? '' : 's'}</span></span>}
                      value={r.hours} max={Math.max(1, ...data.util.map((u) => u.hours))} suffix={`${r.hours} h`} />
                  ))}
                  <p className="xs muted mb-0 mt-2">Excludes cancelled and rejected bookings. Hours are estimates: booked hours for hourly hire, indicative durations for transfers.</p>
                </div>
              )}
            </Panel>

            <Panel title="Customer ratings" actions={<ExportBtn disabled={!data.ratings.length} onClick={() => exportCsv(`ratings-${filterSlug}`, data.rs.dist.slice().reverse(), [
              { label: 'Stars', value: 'score' }, { label: 'Ratings', value: 'count' },
            ])} />}>
              {!data.rs.count ? <EmptyState title="No ratings for these bookings" /> : (
                <div className="stack">
                  <div className="row"><span className="ao-big">{data.rs.avg}</span><div><Stars value={data.rs.avg} /><div className="xs muted">{data.rs.count} rating{data.rs.count === 1 ? '' : 's'} · {data.rs.flagged} flagged for review</div></div></div>
                  <div className="stack-sm">
                    {data.rs.dist.slice().reverse().map((d) => (
                      <HBar key={d.score} label={`${d.score} star${d.score > 1 ? 's' : ''}`} value={d.count} max={data.rs.count} suffix={String(d.count)} />
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </div>

          <Panel title="Support tickets" actions={<ExportBtn disabled={!data.tickets.length} onClick={() => exportCsv(`support-tickets-${filterSlug}`, Object.entries(data.ts.byCategory).map(([c, n]) => ({ c, n })), [
            { label: 'Category', value: (r) => TICKET_CATEGORIES[r.c] || r.c }, { label: 'Tickets', value: 'n' },
          ])} />}>
            {!data.ts.total ? <EmptyState title="No support tickets in this range" /> : (
              <div className="split-even">
                <div className="grid-2">
                  <div className="ao-mini-stat"><span>{data.ts.total}</span>total</div>
                  <div className="ao-mini-stat"><span>{data.ts.open}</span>open</div>
                  <div className="ao-mini-stat"><span>{data.ts.resolved}</span>resolved / closed</div>
                  <div className="ao-mini-stat"><span>{data.ts.escalated}</span>escalated</div>
                </div>
                <div className="stack-sm">
                  {Object.entries(data.ts.byCategory).sort((a, b) => b[1] - a[1]).map(([c, n]) => (
                    <HBar key={c} label={TICKET_CATEGORIES[c] || c} value={n} max={data.ts.total} suffix={String(n)} />
                  ))}
                </div>
              </div>
            )}
            <p className="xs muted mt-4 mb-0">{driverId || vehicleId ? 'Tickets linked to the filtered bookings.' : 'Tickets created in the selected date range.'}</p>
          </Panel>
        </>
      )}
    </div>
  );
}

function HBar({ label, value, max, suffix, tone }) {
  return (
    <div className="hbar">
      <span className="small truncate">{label}</span>
      <span className="hbar-track"><span className={`hbar-fill ao-fill-${tone || 'gold'}`} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%`, display: 'block' }} /></span>
      <span className="small strong text-right">{suffix ?? value}</span>
    </div>
  );
}

function VolumeChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.total));
  const total = days.reduce((s, d) => s + d.total, 0);
  const every = days.length > 16 ? Math.ceil(days.length / 10) : 1;
  if (!total) return <EmptyState title="No bookings in this range">Try a wider date range or remove the driver / vehicle filter.</EmptyState>;
  return (
    <div className="stack">
      <div className="ao-chart-legend small">
        <span><i className="ao-sw ao-sw-done" aria-hidden="true" /> Completed</span>
        <span><i className="ao-sw ao-sw-other" aria-hidden="true" /> Open / upcoming</span>
        <span><i className="ao-sw ao-sw-cancel" aria-hidden="true" /> Cancelled / rejected</span>
        <span className="muted">· {total} bookings</span>
      </div>
      <div className="ao-bars" role="img" aria-label={`Bookings per ${days[0]?.label?.startsWith('w/c') ? 'week' : 'day'}: ${days.map((d) => `${d.label} ${d.total}`).join(', ')}`}>
        {days.map((d, i) => {
          const other = d.total - d.completed - d.cancelled;
          return (
            <div key={d.date} className="ao-bar" title={`${d.label}: ${d.total} total, ${d.completed} completed, ${d.cancelled} cancelled/rejected`}>
              <span className="ao-bar-value">{d.total || ''}</span>
              <div className="ao-bar-stack" style={{ height: `${(d.total / max) * 100}%` }}>
                {d.cancelled > 0 && <span className="ao-sw-cancel" style={{ flexGrow: d.cancelled }} />}
                {other > 0 && <span className="ao-sw-other" style={{ flexGrow: other }} />}
                {d.completed > 0 && <span className="ao-sw-done" style={{ flexGrow: d.completed }} />}
              </div>
              <span className="ao-bar-label" aria-hidden="true">{i % every === 0 ? d.label : ''}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
