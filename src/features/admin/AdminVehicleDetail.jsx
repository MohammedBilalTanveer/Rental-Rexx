import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, Trash2, Plus, X, Wrench, AlertTriangle, MapPin, Globe, EyeOff, Users, Briefcase, Radio, Car, Map as MapIcon, FileText } from 'lucide-react';
import {
  PageHeader, Panel, Button, Field, Input, Textarea, Badge, VehicleStatusBadge, BookingStatusBadge, GpsStatusBadge, KV, Notice,
  EmptyState, ConfirmDialog, DemoNotice, useToast,
} from '../../components/ui';
import { useDB, useCurrentUser, useNow, useAction, useTitle } from '../../hooks/useData';
import {
  categoryLabel, vehicleName, gpsStatus, setVehicleStatus, addMaintenanceNote, saveVehicleDocuments, deleteVehicle, simulateGpsPing,
} from '../../services/fleet';
import { vehicleUtilisation } from '../../services/reports';
import { hasPermission } from '../../services/settings';
import { actorOf } from '../../services/core';
import { VEHICLE_STATUS_META, DRIVER_REPORT_TYPES } from '../../data/constants';
import { formatDateTime, formatDate, formatRelative, toDateInput, fromInputs } from '../../utils/time';
import VehicleForm from './ops/VehicleForm';
import FleetMap from './ops/FleetMap';
import { VehicleImg, DocExpiryBadge, docAlerts, nearestLabel, currentDriverFor, DAY_MS } from './ops/shared';
import './ops/admin-ops.css';

const ACTIVE = ['confirmed', 'driver_assigned', 'in_progress', 'requested', 'under_review'];

export default function AdminVehicleDetail() {
  const { id } = useParams();
  const db = useDB();
  const user = useCurrentUser();
  const now = useNow(30000);
  const navigate = useNavigate();
  const toast = useToast();
  const v = db.vehicles.find((x) => x.id === id);
  useTitle(v ? `${v.registration} · Fleet` : 'Vehicle');
  const canManage = hasPermission(db, user, 'fleet.manage');
  const [editOpen, setEditOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [runStatus, { loading: statusLoading }] = useAction((s) => setVehicleStatus(id, s, actorOf(user)), { success: 'Vehicle status updated', toast });
  const [runPing, { loading: pinging }] = useAction(() => simulateGpsPing(id), { success: 'Sample ping recorded (demo)', toast });
  const [runDelete, { loading: delLoading, error: delError, reset: resetDel }] = useAction(() => deleteVehicle(id, actorOf(user)), {
    onDone: () => { toast.success('Vehicle removed'); navigate('/admin/fleet', { replace: true }); },
  });

  const bookings = useMemo(() => db.bookings.filter((b) => b.vehicleId === id), [db.bookings, id]);
  const upcoming = useMemo(() => bookings.filter((b) => ACTIVE.includes(b.status) && new Date(b.pickupAt).getTime() >= now - 3 * 3600000)
    .sort((a, b) => a.pickupAt.localeCompare(b.pickupAt)), [bookings, now]);
  const recent = useMemo(() => bookings.filter((b) => !upcoming.includes(b)).sort((a, b) => b.pickupAt.localeCompare(a.pickupAt)).slice(0, 8), [bookings, upcoming]);
  const issues = useMemo(() => bookings.flatMap((b) => (b.reports || []).filter((r) => r.type === 'vehicle_issue').map((r) => ({ ...r, booking: b })))
    .sort((a, b) => b.at.localeCompare(a.at)), [bookings]);
  const util = useMemo(() => {
    const from = toDateInput(now - 29 * DAY_MS);
    const to = toDateInput(now);
    const inR = db.bookings.filter((b) => { const d = toDateInput(b.pickupAt); return d >= from && d <= to; });
    return vehicleUtilisation(db, inR).find((u) => u.vehicle.id === id) || { trips: 0, hours: 0 };
  }, [db, id, now]);

  if (!v) {
    if (deleting) return null;
    return (
      <div className="stack-lg">
        <PageHeader title="Vehicle not found" breadcrumb={[{ label: 'Fleet', to: '/admin/fleet' }, { label: 'Not found' }]} />
        <Panel>
          <EmptyState icon={Car} title="This vehicle isn’t in the fleet" action={<Button variant="primary" to="/admin/fleet">Back to fleet</Button>}>
            It may have been removed, or the demo data was reset.
          </EmptyState>
        </Panel>
      </div>
    );
  }

  const st = gpsStatus(v, now);
  const driver = currentDriverFor(db, v.id, now);
  const alerts = docAlerts(v, now);
  const completedAll = bookings.filter((b) => b.status === 'completed').length;
  const blockingTrips = bookings.filter((b) => ['confirmed', 'driver_assigned', 'in_progress'].includes(b.status)).length;

  return (
    <div className="stack-lg">
      <PageHeader
        breadcrumb={[{ label: 'Fleet', to: '/admin/fleet' }, { label: v.registration }]}
        title={`${v.registration} · ${vehicleName(v)}`}
        subtitle={`${categoryLabel(db, v.category)} · ${v.passengers} passengers · ${v.luggage} bags`}
        actions={canManage && (
          <>
            <Button icon={Pencil} onClick={() => setEditOpen(true)}>Edit vehicle</Button>
            <Button variant="danger" icon={Trash2} onClick={() => { resetDel(); setDelOpen(true); }}>Delete</Button>
          </>
        )}
      />

      {(alerts.expired > 0 || alerts.soon > 0) && (
        <Notice tone={alerts.expired ? 'danger' : 'warn'} title="Document attention needed:">
          {alerts.expired > 0 && `${alerts.expired} expired document${alerts.expired > 1 ? 's' : ''}. `}
          {alerts.soon > 0 && `${alerts.soon} due within 30 days. `}
          Review the documents below.
        </Notice>
      )}

      <section className="ao-hero panel" aria-label="Vehicle summary">
        <div className="ao-hero-media"><VehicleImg vehicle={v} w={1200} /></div>
        <div className="ao-hero-body stack">
          <div className="cluster">
            <VehicleStatusBadge value={v.status} />
            {v.showOnWebsite ? <Badge tone="info"><Globe size={12} aria-hidden="true" /> On website</Badge> : <Badge tone="neutral">Hidden from website</Badge>}
            <GpsStatusBadge value={st} />
          </div>
          <KV items={[
            ['Registration', <span key="r" className="mono">{v.registration}</span>],
            ['Make & model', vehicleName(v)],
            ['Year', v.year],
            ['Category', categoryLabel(db, v.category)],
            ['Capacity', `${v.passengers} passengers · ${v.luggage} bags`],
            ['Current driver', driver ? (
              <span key="d">{driver.driver.name} <span className="muted small">({driver.source === 'booking' ? `today · ${driver.booking.reference}` : 'default vehicle'})</span></span>
            ) : 'Not assigned'],
            ['Description', v.description],
          ]} />
          {canManage && (
            <div className="stack-sm">
              <span className="label" id="qs-label">Availability status</span>
              <div className="ao-status-switch" role="group" aria-labelledby="qs-label">
                {Object.entries(VEHICLE_STATUS_META).map(([key, m]) => (
                  <button key={key} type="button" className={`ao-status-btn tone-${m.tone}`} aria-pressed={v.status === key}
                    disabled={statusLoading} onClick={() => v.status !== key && runStatus(key)}>
                    {key === 'in_service' ? 'In service' : m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="split">
        <div className="stack-lg">
          <DocumentsEditor key={JSON.stringify(v.documents)} vehicle={v} now={now} canManage={canManage} />
          <MaintenancePanel vehicle={v} issues={issues} canManage={canManage} />
          <Panel title="Bookings using this vehicle" flush>
            <div className="ao-subhead">Upcoming & active ({upcoming.length})</div>
            <BookingList list={upcoming} empty="No upcoming bookings for this vehicle." />
            <div className="ao-subhead">Recent ({recent.length})</div>
            <BookingList list={recent} empty="No past bookings recorded." />
          </Panel>
        </div>

        <div className="stack-lg">
          <Panel title={<h2 className="row" style={{ gap: 8 }}><Radio size={16} aria-hidden="true" /> GPS (sample)</h2>}
            actions={v.gps && hasPermission(db, user, 'gps.view') && <Button size="sm" variant="ghost" icon={MapIcon} to={`/admin/gps?vehicle=${v.id}`}>Fleet map</Button>}>
            {!v.gpsDeviceId ? (
              <EmptyState icon={Radio} title="No GPS device linked">{canManage ? 'Add a device identifier in Edit vehicle to include it on the sample fleet map.' : 'This vehicle has no device identifier.'}</EmptyState>
            ) : (
              <div className="stack">
                <p className="xs muted mb-0">Sample locations for demonstration — not live GPS.</p>
                <KV items={[
                  ['Device id', <span key="g" className="mono">{v.gpsDeviceId}</span>],
                  ['Status', <GpsStatusBadge key="s" value={st} />],
                  ['Last reported', v.gps ? `${formatDateTime(v.gps.lastReportedAt)} (${formatRelative(v.gps.lastReportedAt, now)})` : 'No sample data'],
                  v.gps && ['Last sample location', <span key="l"><span className="mono xs">{v.gps.lat.toFixed(4)}, {v.gps.lng.toFixed(4)}</span><br /><span className="small">{nearestLabel(v.gps.lat, v.gps.lng)}</span></span>],
                ]} />
                {v.gps && <FleetMap compact vehicles={[v]} now={now} selectedId={v.id} label={`Sample position of ${v.registration}`} />}
                {v.gps?.history?.length > 0 && (
                  <div>
                    <h3 className="ao-h3">Sample location history</h3>
                    <ol className="ao-history">
                      {[...v.gps.history].reverse().map((p, i) => (
                        <li key={i}><MapPin aria-hidden="true" /><div><strong className="small">{formatDateTime(p.at)}</strong><div className="xs muted">{nearestLabel(p.lat, p.lng)}</div></div></li>
                      ))}
                    </ol>
                  </div>
                )}
                {v.gps && canManage && <Button size="sm" variant="outline" loading={pinging} onClick={() => runPing()}>Simulate sample ping (demo)</Button>}
              </div>
            )}
          </Panel>

          <Panel title="Utilisation (last 30 days)">
            <div className="grid-2">
              <div className="ao-mini-stat"><span>{util.trips}</span>trips</div>
              <div className="ao-mini-stat"><span>{util.hours}</span>est. hours</div>
              <div className="ao-mini-stat"><span>{upcoming.length}</span>upcoming</div>
              <div className="ao-mini-stat"><span>{completedAll}</span>completed (all time)</div>
            </div>
            <p className="xs muted mt-4 mb-0">Estimated hours use booked hours for hourly hire and indicative durations for transfers. Derived from sample data.</p>
          </Panel>

          <Panel title="Public website preview" actions={<Button size="sm" variant="ghost" to="/fleet">View fleet page</Button>}>
            <article className="ao-public-card" aria-label="Preview of the public fleet card">
              <VehicleImg vehicle={v} w={700} alt="" />
              <div className="ao-public-body">
                <p className="eyebrow mb-0">{categoryLabel(db, v.category)}</p>
                <h3>{vehicleName(v)}</h3>
                <p className="small muted mb-2">{v.description || 'Description to be confirmed by Rentel Rexx.'}</p>
                <div className="cluster small"><span className="row" style={{ gap: 4 }}><Users size={14} aria-hidden="true" /> {v.passengers} passengers</span><span className="row" style={{ gap: 4 }}><Briefcase size={14} aria-hidden="true" /> {v.luggage} bags</span></div>
              </div>
            </article>
            <p className="xs muted mt-4 mb-0 row" style={{ gap: 6 }}>
              {v.showOnWebsite ? <><Globe size={14} aria-hidden="true" /> Currently shown on the public fleet page.</> : <><EyeOff size={14} aria-hidden="true" /> Hidden — enable “Show on public website” in Edit vehicle.</>}
            </p>
          </Panel>
        </div>
      </div>

      <DemoNotice>Vehicle documents, maintenance notes and GPS positions are sample demo records stored in this browser.</DemoNotice>

      {editOpen && <VehicleForm open vehicle={v} onClose={() => setEditOpen(false)} onSaved={() => setEditOpen(false)} />}
      <ConfirmDialog
        open={delOpen}
        danger
        title={`Delete ${v.registration}?`}
        confirmLabel="Delete vehicle"
        loading={delLoading}
        onClose={() => setDelOpen(false)}
        onConfirm={() => { setDeleting(true); runDelete().then((r) => { if (!r) setDeleting(false); }); }}
      >
        <div className="stack-sm">
          <p className="mb-0">This removes the vehicle from the fleet and the public website. Past bookings keep their history.</p>
          {blockingTrips > 0 && <Notice tone="warn">This vehicle has {blockingTrips} confirmed or active trip{blockingTrips > 1 ? 's' : ''}. Reassign them first, or set the vehicle to Inactive instead.</Notice>}
          {delError && <Notice tone="danger">{delError}</Notice>}
        </div>
      </ConfirmDialog>
    </div>
  );
}

function BookingList({ list, empty }) {
  if (!list.length) return <p className="small muted ao-pad mb-0">{empty}</p>;
  return (
    <ul className="list">
      {list.map((b) => (
        <li key={b.id}>
          <Link to={`/admin/bookings/${b.id}`} className="list-link">
            <div className="flex-1">
              <div className="strong small">{b.reference} · {b.customer?.name || 'Customer'}</div>
              <div className="xs muted">{formatDateTime(b.pickupAt)} · {b.pickup?.address}</div>
            </div>
            <BookingStatusBadge value={b.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function DocumentsEditor({ vehicle: v, now, canManage }) {
  const user = useCurrentUser();
  const toast = useToast();
  const initial = (v.documents || []).map((d) => ({ name: d.name, date: d.expiresOn ? toDateInput(d.expiresOn) : '' }));
  const [rows, setRows] = useState(initial);
  const [errs, setErrs] = useState({});
  const dirty = JSON.stringify(rows) !== JSON.stringify(initial);
  const [run, { loading }] = useAction((docs) => saveVehicleDocuments(v.id, docs, actorOf(user)), { success: 'Documents saved', toast });

  const update = (i, k, val) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: val } : x)));
  const save = (e) => {
    e.preventDefault();
    const e2 = {};
    rows.forEach((r, i) => { if (!r.name.trim() && r.date) e2[i] = 'Enter a document name or remove this row.'; });
    setErrs(e2);
    if (Object.keys(e2).length) return;
    run(rows.filter((r) => r.name.trim()).map((r) => ({ name: r.name.trim(), expiresOn: r.date ? fromInputs(r.date, '00:00') : '' })));
  };

  return (
    <Panel title={<h2 className="row" style={{ gap: 8 }}><FileText size={16} aria-hidden="true" /> Documents</h2>}>
      <form className="stack" onSubmit={save}>
        {!rows.length && <p className="small muted mb-0">No documents recorded.</p>}
        {rows.map((r, i) => (
          <div key={i} className="ao-doc-row">
            <Field label="Document" error={errs[i]}>
              <Input value={r.name} onChange={(e) => update(i, 'name', e.target.value)} disabled={!canManage} placeholder="e.g. Insurance certificate" />
            </Field>
            <Field label="Expiry date">
              <Input type="date" value={r.date} onChange={(e) => update(i, 'date', e.target.value)} disabled={!canManage} />
            </Field>
            <div className="ao-doc-badge">{r.date ? <DocExpiryBadge expiresOn={fromInputs(r.date, '00:00')} now={now} /> : <Badge tone="neutral">No expiry</Badge>}</div>
            {canManage && <Button size="sm" variant="ghost" icon={X} aria-label={`Remove ${r.name || 'document'}`} onClick={() => setRows((x) => x.filter((_, j) => j !== i))} />}
          </div>
        ))}
        {canManage && (
          <div className="row-between">
            <Button size="sm" variant="outline" icon={Plus} onClick={() => setRows((x) => [...x, { name: '', date: '' }])}>Add document</Button>
            <div className="cluster">
              {dirty && <Button size="sm" variant="ghost" onClick={() => { setRows(initial); setErrs({}); }}>Discard</Button>}
              <Button size="sm" variant="primary" type="submit" loading={loading} disabled={!dirty}>Save documents</Button>
            </div>
          </div>
        )}
      </form>
    </Panel>
  );
}

function MaintenancePanel({ vehicle: v, issues, canManage }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [text, setText] = useState('');
  const [run, { loading, error }] = useAction((t) => addMaintenanceNote(v.id, t, actorOf(user)), { success: 'Maintenance note added', toast, onDone: () => setText('') });
  const notes = v.maintenanceNotes || [];
  return (
    <Panel title={<h2 className="row" style={{ gap: 8 }}><Wrench size={16} aria-hidden="true" /> Maintenance & vehicle issues</h2>}>
      <div className="stack">
        {issues.length > 0 && (
          <div className="stack-sm">
            <h3 className="ao-h3">Driver-reported vehicle issues</h3>
            <ul className="ao-notes">
              {issues.map((r) => (
                <li key={r.id} className="is-issue">
                  <AlertTriangle aria-hidden="true" />
                  <div>
                    <div className="small">{r.text || DRIVER_REPORT_TYPES[r.type]}</div>
                    <div className="xs muted">{formatDateTime(r.at)} · {r.by?.name} · <Link to={`/admin/bookings/${r.booking.id}`} className="ao-link">{r.booking.reference}</Link></div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="stack-sm">
          <h3 className="ao-h3">Maintenance notes</h3>
          {notes.length ? (
            <ul className="ao-notes">
              {notes.map((n, i) => (
                <li key={i}>
                  <Wrench aria-hidden="true" />
                  <div><div className="small">{n.text}</div><div className="xs muted">{formatDate(n.at)} · {n.by}</div></div>
                </li>
              ))}
            </ul>
          ) : <p className="small muted mb-0">No maintenance notes yet.</p>}
        </div>
        {canManage && (
          <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); run(text); }}>
            <Field label="Add maintenance note" error={error}>
              <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Service booked, damage noted, tyres replaced…" />
            </Field>
            <div><Button type="submit" size="sm" variant="primary" loading={loading} disabled={!text.trim()}>Add note</Button></div>
          </form>
        )}
      </div>
    </Panel>
  );
}
