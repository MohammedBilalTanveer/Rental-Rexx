import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pencil, UserCheck, PauseCircle, UserX, Phone, Mail, Car, ScrollText, LifeBuoy, ShieldCheck, Info } from 'lucide-react';
import {
  PageHeader, Panel, Button, Badge, RoleBadge, AccountStatusBadge, AvailabilityBadge, BookingStatusBadge, TicketStatusBadge, PriorityBadge,
  KV, Avatar, EmptyState, ConfirmDialog, Notice, Stars, VehicleStatusBadge, useToast,
} from '../../components/ui';
import { useDB, useCurrentUser, useAction, useNow, useTitle } from '../../hooks/useData';
import { setEmployeeStatus } from '../../services/people';
import { punctuality } from '../../services/bookings';
import { hasPermission } from '../../services/settings';
import { actorOf } from '../../services/core';
import { vehicleName, vehicleImage } from '../../services/fleet';
import { OPEN_BOOKING_STATUSES, OPEN_TICKET_STATUSES, PUNCTUALITY_META, ROLE_LABELS } from '../../data/constants';
import { formatDate, formatDateTime, formatRelative } from '../../utils/time';
import { NotFoundState, ExpiryBadge, isAdminAccount, phoneOf } from './core/shared';
import EmployeeFormModal from './core/EmployeeFormModal';
import './core/admin-core.css';

const STATUS_ACTIONS = {
  active: { label: 'Activate', icon: UserCheck, title: 'Activate account?', message: 'The employee will be able to sign in to their portal again.', success: 'Account activated' },
  suspended: { label: 'Suspend', icon: PauseCircle, title: 'Suspend account?', message: 'The employee will be signed out of their portal and cannot sign in until reactivated. Drivers are set to off duty.', danger: true, success: 'Account suspended' },
  deactivated: { label: 'Deactivate', icon: UserX, title: 'Deactivate account?', message: 'Use this when someone leaves Rentel Rexx. Their history is kept. Drivers are set to off duty — reassign their upcoming trips.', danger: true, success: 'Account deactivated' },
};
const SMALL_SAMPLE = 5;

function TripRow({ b }) {
  return (
    <li>
      <Link to={`/admin/bookings/${b.id}`} className="ac-item">
        <span className="ac-item-main">
          <span className="ac-item-title"><span className="mono">{b.reference}</span> · {b.customer.name}</span>
          <span className="ac-item-sub" style={{ display: 'block' }}>{formatDateTime(b.pickupAt)} · {b.pickup.address}</span>
        </span>
        <span className="ac-item-aside"><BookingStatusBadge value={b.status} /></span>
      </Link>
    </li>
  );
}

export default function AdminEmployeeDetail() {
  const { id } = useParams();
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const now = useNow(60000);
  const e = db.employees.find((x) => x.id === id);
  useTitle(e ? e.name : 'Employee not found');
  const [editOpen, setEditOpen] = useState(false);
  const [pending, setPending] = useState(null);

  const [runStatus, statusState] = useAction((s) => setEmployeeStatus(id, s, actorOf(user)), {
    toast, success: () => STATUS_ACTIONS[pending]?.success, onDone: () => setPending(null),
  });

  const data = useMemo(() => {
    if (!e) return null;
    const trips = db.bookings.filter((b) => b.driverId === e.id);
    const upcoming = trips.filter((b) => OPEN_BOOKING_STATUSES.includes(b.status)).sort((a, b) => a.pickupAt.localeCompare(b.pickupAt));
    const recent = trips.filter((b) => !OPEN_BOOKING_STATUSES.includes(b.status)).sort((a, b) => b.pickupAt.localeCompare(a.pickupAt)).slice(0, 8);
    const measured = trips.filter((b) => b.status === 'completed' || b.arrivedAt || b.gpsArrivalAt);
    const punct = { early: 0, on_time: 0, delayed: 0, not_recorded: 0 };
    measured.forEach((b) => {
      const k = punctuality(b, db.settings.gracePeriodMinutes, now).key;
      if (k in punct) punct[k] += 1;
    });
    const recorded = punct.early + punct.on_time + punct.delayed;
    const ratings = db.ratings.filter((r) => r.driverId === e.id);
    return {
      upcoming,
      recent,
      completed: trips.filter((b) => b.status === 'completed').length,
      punct,
      recorded,
      onTimePct: recorded ? Math.round(((punct.early + punct.on_time) / recorded) * 100) : null,
      ratings,
      avg: ratings.length ? ratings.reduce((s, r) => s + r.score, 0) / ratings.length : null,
      tickets: db.tickets.filter((t) => t.assigneeId === e.id && OPEN_TICKET_STATUSES.includes(t.status)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      activity: db.activity.filter((a) => a.actor?.id === e.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15),
      vehicle: db.vehicles.find((v) => v.id === e.vehicleId),
    };
  }, [db, e, now]);

  if (!e) {
    return (
      <div>
        <PageHeader title="Employee not found" breadcrumb={[{ label: 'Employees', to: '/admin/employees' }, { label: 'Not found' }]} />
        <NotFoundState title="We couldn’t find this employee" backTo="/admin/employees" backLabel="Back to employees" />
      </div>
    );
  }

  const isSelf = e.id === user?.id;
  const isSuper = user?.role === 'superadmin';
  const protectedAccount = isAdminAccount(e) && !isSuper;
  const canManage = hasPermission(db, user, 'employees.manage');
  const canEdit = canManage && !protectedAccount;
  const canStatus = canManage && !protectedAccount && !isSelf;
  const isDriver = e.role === 'driver';
  const cfg = STATUS_ACTIONS[pending];


  return (
    <div>
      <PageHeader
        breadcrumb={[{ label: 'Employees', to: '/admin/employees' }, { label: e.name }]}
        title={e.name}
        subtitle={`${ROLE_LABELS[e.role]} · ${e.employeeNo} · account created ${formatDate(e.createdAt)}`}
      />

      {protectedAccount && (
        <Notice tone="info" icon={ShieldCheck} className="mb-4" title="Admin account.">
          Only a Super Admin can edit, change the role of, or change the status of Admin and Super Admin accounts.
        </Notice>
      )}
      {isSuper && isAdminAccount(e) && (
        <Notice tone="info" icon={ShieldCheck} className="mb-4">
          Admin accounts are also listed under <Link to="/admin/system/admins" style={{ textDecoration: 'underline' }}>Admin accounts</Link>.
        </Notice>
      )}

      <div className="split">
        <div className="stack-lg" style={{ minWidth: 0 }}>
          <Panel>
            <div className="stack">
              <div className="ac-profile">
                <Avatar name={e.name} size="lg" navy />
                <div className="flex-1">
                  <h2>{e.name}{isSelf && <span className="small muted" style={{ fontFamily: 'var(--font-sans)' }}> (you)</span>}</h2>
                  <div className="small muted" style={{ overflowWrap: 'anywhere' }}>{e.email}</div>
                  <div className="ac-profile-badges">
                    <RoleBadge role={e.role} />
                    <AccountStatusBadge value={e.status} />
                    {isDriver && <AvailabilityBadge value={e.availability} />}
                  </div>
                </div>
              </div>
              {(canEdit || canStatus) ? (
                <div className="cluster">
                  {canEdit && <Button size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>Edit profile & role</Button>}
                  {canStatus && ['active', 'suspended', 'deactivated'].filter((s) => s !== e.status).map((s) => {
                    const a = STATUS_ACTIONS[s];
                    return <Button key={s} size="sm" variant={a.danger ? 'danger' : 'outline'} icon={a.icon} onClick={() => setPending(s)}>{a.label}</Button>;
                  })}
                </div>
              ) : null}
              {isSelf && canManage && <p className="xs muted mb-0">You cannot change the status of your own account.</p>}
              {!canManage && <p className="xs muted mb-0">Your role can view this employee but not change the account.</p>}
            </div>
          </Panel>

          <Panel title="Responsibilities">
            {e.responsibilities ? <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{e.responsibilities}</p> : <p className="muted small mb-0">No responsibilities recorded.</p>}
          </Panel>

          {isDriver && (
            <>
              <Panel title="Upcoming trips" flush actions={<span className="small muted">{data.upcoming.length}</span>}>
                {data.upcoming.length ? <ul className="list">{data.upcoming.map((b) => <TripRow key={b.id} b={b} />)}</ul>
                  : <EmptyState icon={Car} title="No upcoming trips">Assign trips from a booking’s detail page.</EmptyState>}
              </Panel>
              <Panel title="Recent trips" flush>
                {data.recent.length ? <ul className="list">{data.recent.map((b) => <TripRow key={b.id} b={b} />)}</ul>
                  : <EmptyState icon={Car} title="No past trips yet" />}
              </Panel>
            </>
          )}

          {e.role === 'support' && (
            <Panel title="Assigned open tickets" flush actions={<span className="small muted">{data.tickets.length}</span>}>
              {data.tickets.length ? (
                <ul className="list">
                  {data.tickets.map((t) => (
                    <li key={t.id}>
                      <Link to={`/admin/tickets/${t.id}`} className="ac-item">
                        <span className="ac-icon-dot gold"><LifeBuoy aria-hidden="true" /></span>
                        <span className="ac-item-main">
                          <span className="ac-item-title">{t.subject}</span>
                          <span className="ac-item-sub" style={{ display: 'block' }}>{t.reference} · updated {formatRelative(t.updatedAt, now)}</span>
                        </span>
                        <span className="ac-item-aside"><TicketStatusBadge value={t.status} /><PriorityBadge value={t.priority} /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState icon={LifeBuoy} title="No open tickets assigned" />}
            </Panel>
          )}

          <Panel title="Recent activity by this employee" flush>
            {data.activity.length ? (
              <ul className="list">
                {data.activity.map((a) => (
                  <li key={a.id}>
                    <div className="ac-item">
                      <span className="ac-icon-dot"><ScrollText aria-hidden="true" /></span>
                      <span className="ac-item-main">
                        <span className="ac-item-title" style={{ fontWeight: 500 }}>{a.summary}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>{formatDateTime(a.at)}</span>
                      </span>
                      <span className="ac-item-aside"><span className="xs muted">{formatRelative(a.at, now)}</span></span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={ScrollText} title="No recorded activity">Actions taken by this employee in the demo appear here.</EmptyState>}
          </Panel>
        </div>

        <aside className="stack-lg" style={{ minWidth: 0 }}>
          <Panel title="Contact & account">
            <KV
              items={[
                ['Email', <a key="e" href={`mailto:${e.email}`} className="row" style={{ gap: 4, textDecoration: 'underline', overflowWrap: 'anywhere' }}><Mail size={14} aria-hidden="true" />{e.email}</a>],
                ['Phone', phoneOf(e) ? <a key="p" href={`tel:${phoneOf(e).replace(/\s/g, '')}`} className="row" style={{ gap: 4, textDecoration: 'underline' }}><Phone size={14} aria-hidden="true" />{phoneOf(e)}</a> : null],
                ['Employee no.', <span key="n" className="mono">{e.employeeNo}</span>],
                ['Role', ROLE_LABELS[e.role]],
                ['Created', formatDate(e.createdAt)],
              ]}
            />
          </Panel>

          {isDriver && (
            <>
              <Panel title="Driver details">
                <div className="stack">
                  <KV
                    items={[
                      ['Availability', <AvailabilityBadge key="a" value={e.availability} />],
                      ['Licence expiry', <ExpiryBadge key="l" value={e.licenceExpiry} now={now} />],
                    ]}
                  />
                  <div>
                    <div className="xs muted mb-2" style={{ fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Default vehicle</div>
                    {data.vehicle ? (
                      <Link to={`/admin/fleet/${data.vehicle.id}`} className="ac-vehicle">
                        <img src={vehicleImage(data.vehicle, 300)} alt={`${vehicleName(data.vehicle)} (sample photo)`} loading="lazy" />
                        <span style={{ minWidth: 0 }}>
                          <span className="strong mono" style={{ display: 'block' }}>{data.vehicle.registration}</span>
                          <span className="small" style={{ display: 'block' }}>{vehicleName(data.vehicle)}</span>
                          <VehicleStatusBadge value={data.vehicle.status} />
                        </span>
                      </Link>
                    ) : <p className="small muted mb-0">No default vehicle.</p>}
                  </div>
                </div>
              </Panel>

              <Panel title="Punctuality & ratings">
                <div className="stack">
                  <div className="ac-minis">
                    <div className="ac-mini"><b>{data.completed}</b><span>Completed trips</span></div>
                    <div className="ac-mini"><b>{data.onTimePct === null ? '—' : `${data.onTimePct}%`}</b><span>On time or early</span></div>
                    <div className="ac-mini"><b>{data.avg === null ? '—' : data.avg.toFixed(1)}</b><span>Avg rating ({data.ratings.length})</span></div>
                  </div>
                  <div>
                    {['early', 'on_time', 'delayed', 'not_recorded'].map((k) => (
                      <div key={k} className="row-between small" style={{ padding: '4px 0' }}>
                        <Badge tone={PUNCTUALITY_META[k].tone}>{PUNCTUALITY_META[k].label}</Badge>
                        <strong>{data.punct[k]}</strong>
                      </div>
                    ))}
                  </div>
                  {data.avg !== null && <div className="row small"><Stars value={data.avg} /> <span className="muted">from {data.ratings.length} rating{data.ratings.length === 1 ? '' : 's'}</span></div>}
                  {(data.recorded < SMALL_SAMPLE || data.ratings.length < SMALL_SAMPLE) && (
                    <Notice tone="neutral" icon={Info}>Small sample — fewer than {SMALL_SAMPLE} recorded trips or ratings. Avoid drawing conclusions from these figures.</Notice>
                  )}
                  <p className="xs muted mb-0">Based on driver-entered arrivals, falling back to sample GPS readings. Demo data only.</p>
                </div>
              </Panel>
            </>
          )}
        </aside>
      </div>

      {editOpen && canEdit && <EmployeeFormModal employee={e} onClose={() => setEditOpen(false)} onSaved={() => setEditOpen(false)} />}
      {cfg && (
        <ConfirmDialog
          open
          title={cfg.title}
          message={cfg.message}
          confirmLabel={cfg.label}
          danger={cfg.danger}
          loading={statusState.loading}
          onClose={() => setPending(null)}
          onConfirm={() => runStatus(pending)}
        >
          <p className="small muted mb-0">{e.name} · {ROLE_LABELS[e.role]} · currently {e.status}</p>
          {isDriver && data.upcoming.length > 0 && pending !== 'active' && (
            <Notice tone="warn" className="mt-4">{e.name} has {data.upcoming.length} open trip{data.upcoming.length === 1 ? '' : 's'}. Reassign them after this change.</Notice>
          )}
          {statusState.error && <Notice tone="danger" className="mt-4">{statusState.error}</Notice>}
        </ConfirmDialog>
      )}
    </div>
  );
}
