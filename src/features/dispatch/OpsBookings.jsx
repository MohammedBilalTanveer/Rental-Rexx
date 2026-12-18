import { useMemo, useState } from 'react';
import { UserPlus, Check, Info, AlertTriangle } from 'lucide-react';
import { useDB, useNow, useCurrentUser, useAction, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, Tabs, SearchInput, Field, Input, Select, Button, EmptyState, BookingStatusBadge, useToast,
} from '../../components/ui';
import { DataTable } from '../../components/ui/DataTable';
import { usePortalBase, AssignDialog } from '../../components/ops';
import { filterBookings, setBookingStatus } from '../../services/bookings';
import { hasPermission } from '../../services/settings';
import { actorOf } from '../../services/core';
import { categoryLabel } from '../../services/fleet';
import { OPEN_BOOKING_STATUSES } from '../../data/constants';
import { formatDateShort, formatTime, formatRelative } from '../../utils/time';
import { routeSummary } from './shared';
import './dispatch.css';

const TABS = [
  { id: 'new', label: 'New', test: (b) => b.status === 'requested' },
  { id: 'review', label: 'Under review', test: (b) => b.status === 'under_review' },
  { id: 'unassigned', label: 'Confirmed – unassigned', test: (b) => b.status === 'confirmed' && !b.driverId },
  { id: 'assigned', label: 'Assigned', test: (b) => b.status === 'driver_assigned' },
  { id: 'in_progress', label: 'In progress', test: (b) => b.status === 'in_progress' },
  { id: 'open', label: 'All open', test: (b) => OPEN_BOOKING_STATUSES.includes(b.status) },
];

function ConfirmButton({ booking: b }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [run, { loading }] = useAction(() => setBookingStatus(b.id, 'confirmed', actorOf(user)), { success: `${b.reference} confirmed`, toast });
  return <Button size="sm" variant="outline" icon={Check} loading={loading} onClick={() => run()} aria-label={`Confirm ${b.reference}`}>Confirm</Button>;
}

export default function OpsBookings() {
  useTitle('Booking queue');
  const db = useDB();
  const now = useNow();
  const user = useCurrentUser();
  const base = usePortalBase();
  const canAssign = hasPermission(db, user, 'bookings.assign');
  const canManage = hasPermission(db, user, 'bookings.manage');
  const [tab, setTab] = useState('new');
  const [f, setF] = useState({ q: '', dateFrom: '', dateTo: '', type: '', category: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [assignId, setAssignId] = useState(null);

  const emp = useMemo(() => Object.fromEntries(db.employees.map((e) => [e.id, e])), [db]);
  const veh = useMemo(() => Object.fromEntries(db.vehicles.map((v) => [v.id, v])), [db]);

  const base_ = useMemo(
    () => filterBookings(db, { q: f.q, dateFrom: f.dateFrom, dateTo: f.dateTo, type: f.type }).filter((b) => !f.category || b.vehicleCategory === f.category),
    [db, f]
  );
  const tabs = TABS.map((t) => ({ id: t.id, label: t.label, count: base_.filter(t.test).length }));
  const rows = base_.filter(TABS.find((t) => t.id === tab).test);

  const columns = [
    { key: 'ref', label: 'Reference', render: (b) => <span className="cell-main mono">{b.reference}</span> },
    {
      key: 'pickup', label: 'Pickup', render: (b) => (
        <div>
          <div className="cell-main nowrap">{formatDateShort(b.pickupAt)} · {formatTime(b.pickupAt)}</div>
          <div className="cell-sub">{formatRelative(b.pickupAt, now)}</div>
        </div>
      ),
    },
    { key: 'customer', label: 'Customer', render: (b) => b.customer.name },
    { key: 'route', label: 'Route', render: (b) => <span className="small">{routeSummary(b)}</span> },
    { key: 'pax', label: 'Pax', render: (b) => b.passengers },
    { key: 'cat', label: 'Category', render: (b) => <span className="small">{categoryLabel(db, b.vehicleCategory)}</span> },
    {
      key: 'res', label: 'Driver / vehicle', render: (b) => (b.driverId ? (
        <div><div className="small strong">{emp[b.driverId]?.name}</div><div className="cell-sub">{veh[b.vehicleId]?.registration || '—'}</div></div>
      ) : <span className="ops-unassigned small"><AlertTriangle aria-hidden="true" /> Unassigned</span>),
    },
    { key: 'status', label: 'Status', render: (b) => <BookingStatusBadge value={b.status} /> },
    {
      key: 'actions', label: 'Actions', hideLabel: true, render: (b) => (
        <div className="ops-actions">
          {canManage && ['requested', 'under_review'].includes(b.status) && <ConfirmButton booking={b} />}
          {canAssign && ['confirmed', 'driver_assigned'].includes(b.status) && (
            <Button size="sm" variant={b.driverId ? 'outline' : 'primary'} icon={UserPlus} onClick={() => setAssignId(b.id)} aria-label={`${b.driverId ? 'Change assignment for' : 'Assign'} ${b.reference}`}>
              {b.driverId ? 'Change' : 'Assign'}
            </Button>
          )}
          <Button size="sm" variant="ghost" to={`${base}/bookings/${b.id}`} aria-label={`Review ${b.reference}`}>Review</Button>
        </div>
      ),
    },
  ];

  const assignBooking = db.bookings.find((b) => b.id === assignId);

  return (
    <div className="stack-lg">
      <PageHeader title="Booking queue" subtitle="Review incoming requests and dispatch drivers and vehicles manually." />
      <Panel flush>
        <div className="tabs-pad"><Tabs label="Queue views" tabs={tabs} value={tab} onChange={setTab} /></div>
        <form className="toolbar" role="search" aria-label="Filter bookings" onSubmit={(e) => e.preventDefault()}>
          <SearchInput label="Search" placeholder="Reference, customer, address, driver" value={f.q} onChange={set('q')} />
          <Field label="From"><Input type="date" value={f.dateFrom} onChange={set('dateFrom')} /></Field>
          <Field label="To"><Input type="date" value={f.dateTo} min={f.dateFrom || undefined} onChange={set('dateTo')} /></Field>
          <Field label="Type"><Select value={f.type} onChange={set('type')} placeholder="All types" options={db.settings.bookingTypes.map((t) => ({ value: t.id, label: t.label }))} /></Field>
          <Field label="Vehicle category"><Select value={f.category} onChange={set('category')} placeholder="All categories" options={db.settings.vehicleCategories.map((c) => ({ value: c.id, label: c.label }))} /></Field>
        </form>
        {!canManage && (tab === 'new' || tab === 'review') && (
          <div className="ops-banner"><Info aria-hidden="true" /> Confirming or rejecting requests needs the “bookings.manage” permission — open the booking to review details, or ask an admin.</div>
        )}
        <DataTable
          caption="Booking queue"
          columns={columns}
          rows={rows}
          rowLink={(b) => `${base}/bookings/${b.id}`}
          empty={<EmptyState title="Queue is clear">No bookings in this view with the current filters.</EmptyState>}
        />
      </Panel>
      {assignBooking && <AssignDialog open booking={assignBooking} onClose={() => setAssignId(null)} />}
    </div>
  );
}
