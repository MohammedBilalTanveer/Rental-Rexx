import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Info, MapPin, Radio, X, ExternalLink } from 'lucide-react';
import { PageHeader, Panel, Button, GpsStatusBadge, VehicleStatusBadge, KV, EmptyState, Badge, useToast } from '../../components/ui';
import { usePortalBase } from '../../components/ops';
import { useDB, useCurrentUser, useNow, useAction, useTitle } from '../../hooks/useData';
import { gpsStatus, vehicleName, categoryLabel, simulateGpsPing } from '../../services/fleet';
import { hasPermission } from '../../services/settings';
import { formatDateTime, formatTime, formatRelative } from '../../utils/time';
import FleetMap, { MapLegend } from './ops/FleetMap';
import { currentDriverFor, nearestLabel, VehicleImg } from './ops/shared';
import './ops/admin-ops.css';

const ORDER = { reporting: 0, stale: 1, offline: 2, none: 3 };

export default function AdminGps() {
  useTitle('Fleet map (sample)');
  const db = useDB();
  const user = useCurrentUser();
  const now = useNow(15000);
  const base = usePortalBase();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('vehicle') || '';
  const select = (id) => {
    const p = new URLSearchParams(params);
    if (!id || id === selectedId) p.delete('vehicle'); else p.set('vehicle', id);
    setParams(p, { replace: true });
  };
  const isAdmin = user && (user.role === 'admin' || user.role === 'superadmin');
  const canPing = hasPermission(db, user, 'fleet.manage');
  const [runPing, { loading: pinging }] = useAction((id) => simulateGpsPing(id), { success: 'Sample ping recorded (demo)', toast });

  const items = useMemo(() => db.vehicles.map((v) => ({ v, st: gpsStatus(v, now), drv: currentDriverFor(db, v.id, now) }))
    .sort((a, b) => ORDER[a.st] - ORDER[b.st] || a.v.registration.localeCompare(b.v.registration)), [db, now]);
  const tracked = items.filter((i) => i.st !== 'none');
  const untracked = items.filter((i) => i.st === 'none');
  const counts = tracked.reduce((m, i) => ({ ...m, [i.st]: (m[i.st] || 0) + 1 }), {});
  const sel = items.find((i) => i.v.id === selectedId && i.st !== 'none');

  return (
    <div className="stack-lg">
      <PageHeader
        title="Fleet map (sample)"
        subtitle="Last known sample position for each vehicle with a GPS device identifier."
        actions={<span className="cluster">
          <Badge tone="ok">{counts.reporting || 0} reporting</Badge>
          <Badge tone="warn">{counts.stale || 0} stale</Badge>
          <Badge tone="neutral">{counts.offline || 0} offline</Badge>
        </span>}
      />

      <div className="ao-gps-banner" role="note">
        <Info aria-hidden="true" />
        <div>
          <strong>Sample locations for demonstration — not live GPS.</strong>{' '}
          Live tracking requires a GPS provider integration.
        </div>
      </div>

      <div className="ao-gps-layout">
        <div className="stack">
          <Panel flush className="ao-map-panel">
            <FleetMap vehicles={db.vehicles} now={now} selectedId={selectedId} onSelect={select} />
            <div className="ao-map-foot">
              <MapLegend />
              <span className="xs muted">Select a marker or a vehicle in the list to see its sample history.</span>
            </div>
          </Panel>

          {sel && (
            <Panel
              title={<h2 className="row" style={{ gap: 8 }}><MapPin size={16} aria-hidden="true" /> {sel.v.registration} · sample position</h2>}
              actions={<Button size="sm" variant="ghost" icon={X} aria-label="Close vehicle details" onClick={() => select('')} />}
              id="gps-selected"
            >
              <div className="ao-sel">
                <VehicleImg vehicle={sel.v} w={480} className="ao-sel-img" alt="" />
                <div className="stack">
                  <KV items={[
                    ['Vehicle', `${vehicleName(sel.v)} · ${categoryLabel(db, sel.v.category)}`],
                    ['Availability', <VehicleStatusBadge key="vs" value={sel.v.status} />],
                    ['GPS status', <GpsStatusBadge key="gs" value={sel.st} />],
                    ['Device id', <span key="d" className="mono">{sel.v.gpsDeviceId}</span>],
                    ['Driver', sel.drv ? `${sel.drv.driver.name}${sel.drv.source === 'default' ? ' (default vehicle)' : ''}` : 'Not assigned'],
                    sel.drv?.booking && ['Today’s booking', <Link key="b" className="ao-link" to={`${base}/bookings/${sel.drv.booking.id}`}>{sel.drv.booking.reference} · {formatTime(sel.drv.booking.pickupAt)}</Link>],
                    ['Last reported', `${formatDateTime(sel.v.gps.lastReportedAt)} (${formatRelative(sel.v.gps.lastReportedAt, now)})`],
                    ['Last sample location', <span key="l">{nearestLabel(sel.v.gps.lat, sel.v.gps.lng)}<br /><span className="mono xs muted">{sel.v.gps.lat.toFixed(4)}, {sel.v.gps.lng.toFixed(4)}</span></span>],
                  ]} />
                  <div className="cluster">
                    {canPing && <Button size="sm" variant="outline" icon={Radio} loading={pinging} onClick={() => runPing(sel.v.id)}>Simulate sample ping (demo)</Button>}
                    {isAdmin && <Button size="sm" variant="ghost" iconRight={ExternalLink} to={`/admin/fleet/${sel.v.id}`}>Vehicle details</Button>}
                  </div>
                </div>
              </div>
              {sel.v.gps.history?.length > 0 && (
                <div className="mt-6">
                  <h3 className="ao-h3">Sample location history</h3>
                  <ol className="ao-history">
                    {[...sel.v.gps.history].reverse().map((p, i) => (
                      <li key={i}><MapPin aria-hidden="true" /><div><strong className="small">{formatTime(p.at)}</strong> <span className="xs muted">· {formatRelative(p.at, now)}</span><div className="xs muted">{nearestLabel(p.lat, p.lng)}</div></div></li>
                    ))}
                  </ol>
                </div>
              )}
            </Panel>
          )}
        </div>

        <Panel title="Vehicles" flush className="ao-gps-list">
          {!tracked.length ? (
            <EmptyState icon={Radio} title="No vehicles with GPS devices">Add a GPS device identifier to a vehicle to include it on the sample map.</EmptyState>
          ) : (
            <ul className="ao-gps-items">
              {tracked.map(({ v, st, drv }) => (
                <li key={v.id}>
                  <button type="button" className="ao-gps-item" aria-pressed={selectedId === v.id} onClick={() => select(v.id)}>
                    <span className={`ao-gps-dot is-${st}`} aria-hidden="true" />
                    <span className="flex-1">
                      <span className="strong small">{v.registration}</span> <span className="xs muted">{vehicleName(v)}</span>
                      <span className="xs muted ao-block">{drv ? drv.driver.name : 'No driver assigned'} · {formatRelative(v.gps.lastReportedAt, now)}</span>
                    </span>
                    <GpsStatusBadge value={st} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {untracked.length > 0 && (
            <>
              <div className="ao-subhead">No GPS device ({untracked.length})</div>
              <ul className="list">
                {untracked.map(({ v, drv }) => (
                  <li key={v.id} className="row-between">
                    <span>
                      {isAdmin ? <Link className="strong small ao-link" to={`/admin/fleet/${v.id}`}>{v.registration}</Link> : <span className="strong small">{v.registration}</span>}{' '}
                      <span className="xs muted">{vehicleName(v)}{drv ? ` · ${drv.driver.name}` : ''}</span>
                    </span>
                    <GpsStatusBadge value="none" />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
