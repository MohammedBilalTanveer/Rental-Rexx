import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Radio, AlertTriangle, Phone } from 'lucide-react';
import { useDB, useNow, useTitle } from '../../hooks/useData';
import { PageHeader, Badge, Notice, EmptyState, PunctualityBadge, TripStatusBadge } from '../../components/ui';
import { usePortalBase } from '../../components/ops';
import { punctuality } from '../../services/bookings';
import { DRIVER_REPORT_TYPES } from '../../data/constants';
import { formatTime, formatRelative } from '../../utils/time';
import { isOpen, routeSummary } from './shared';
import './dispatch.css';

const STAGES = [
  { id: 'acknowledged', title: 'Acknowledged', match: (b) => b.tripStatus === 'acknowledged' },
  { id: 'en_route', title: 'En route', match: (b) => b.tripStatus === 'en_route' },
  { id: 'arrived', title: 'Arrived', match: (b) => b.tripStatus === 'arrived' },
  { id: 'onboard', title: 'Passenger onboard / started', match: (b) => ['picked_up', 'started'].includes(b.tripStatus) },
];

export default function OpsActiveTrips() {
  useTitle('Active trips');
  const db = useDB();
  const now = useNow(15000);
  const base = usePortalBase();
  const grace = db.settings.gracePeriodMinutes;

  const cols = useMemo(() => {
    const emp = Object.fromEntries(db.employees.map((e) => [e.id, e]));
    const veh = Object.fromEntries(db.vehicles.map((v) => [v.id, v]));
    // Acknowledged trips only matter when the pickup is within the next 12 hours.
    const live = db.bookings.filter((b) => isOpen(b) && b.driverId && (
      b.tripStatus !== 'acknowledged' || new Date(b.pickupAt).getTime() - now < 12 * 3600000
    ));
    return STAGES.map((s) => ({
      ...s,
      trips: live.filter(s.match).sort((a, z) => a.pickupAt.localeCompare(z.pickupAt)).map((b) => ({
        b, p: punctuality(b, grace, now), driver: emp[b.driverId], vehicle: veh[b.vehicleId],
        report: [...(b.reports || [])].sort((x, y) => y.at.localeCompare(x.at))[0],
        lastUpdate: b.history?.length ? b.history[b.history.length - 1].at : b.updatedAt,
      })),
    }));
  }, [db, now, grace]);

  const total = cols.reduce((s, c) => s + c.trips.length, 0);

  return (
    <div className="stack-lg">
      <PageHeader title="Active trips" subtitle="Trips grouped by the latest stage reported by the driver." />
      <Notice tone="gold" icon={Radio} title="Status from driver updates / sample data — not live tracking.">
        Stages change when drivers tap through their trip in the driver app (demo). This board refreshes every 15 seconds.
      </Notice>

      {total === 0 ? (
        <EmptyState icon={Radio} title="No active trips">Trips appear here once a driver acknowledges an assignment due within 12 hours.</EmptyState>
      ) : (
        <div className="board">
          {cols.map((c) => (
            <section key={c.id} className="board-col" aria-labelledby={`col-${c.id}`}>
              <header><h2 id={`col-${c.id}`}>{c.title}</h2><Badge tone="neutral" noDot>{c.trips.length}</Badge></header>
              {c.trips.length ? (
                <ul className="board-cards">
                  {c.trips.map(({ b, p, driver, vehicle, report, lastUpdate }) => (
                    <li key={b.id} className={`trip-card${p.key === 'delayed' ? ' late' : ''}`}>
                      <div className="row-between">
                        <Link to={`${base}/bookings/${b.id}`} className="mono strong">{b.reference}</Link>
                        <span className="small strong">{formatTime(b.pickupAt)}</span>
                      </div>
                      <div className="small">{b.customer.name} · {b.passengers} pax</div>
                      <div className="xs muted">{routeSummary(b)}</div>
                      <div className="xs">
                        {driver?.name || 'Driver —'}{vehicle ? ` · ${vehicle.registration}` : ''}
                        {driver?.phone && <a href={`tel:${(driver.countryCode || '') + driver.phone.replace(/\s/g, '')}`} className="row" style={{ gap: 4, display: 'inline-flex', marginLeft: 6 }} aria-label={`Call ${driver.name}`}><Phone size={12} aria-hidden="true" /></a>}
                      </div>
                      <div className="cluster">
                        <TripStatusBadge value={b.tripStatus} />
                        <PunctualityBadge value={p.key} minutes={p.minutes} overdue={p.overdue} />
                      </div>
                      {report && (
                        <div className="report">
                          <strong><AlertTriangle size={11} aria-hidden="true" /> {DRIVER_REPORT_TYPES[report.type]}{report.delayMinutes ? ` · ~${report.delayMinutes} min` : ''}</strong>
                          {report.text && <div>{report.text}</div>}
                          <div className="muted">{formatRelative(report.at, now)} · driver-entered</div>
                        </div>
                      )}
                      <div className="xs muted">Last update {formatRelative(lastUpdate, now)}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="small muted" style={{ padding: 'var(--sp-4)', margin: 0 }}>No trips at this stage.</p>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
