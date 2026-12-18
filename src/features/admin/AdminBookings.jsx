import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Download, AlertTriangle, X, CalendarSearch } from 'lucide-react';
import {
  PageHeader, Panel, Tabs, SearchInput, Field, Input, Select, DataTable, BookingStatusBadge, TripStatusBadge, Badge, Button, EmptyState, useToast,
} from '../../components/ui';
import { usePortalBase, bookingTypeLabel } from '../../components/ops';
import { useDB, useCurrentUser, useNow, useTitle } from '../../hooks/useData';
import { filterBookings, needsAttention } from '../../services/bookings';
import { hasPermission } from '../../services/settings';
import { toCSV, downloadCSV } from '../../services/reports';
import { BOOKING_STATUS_META, OPEN_BOOKING_STATUSES } from '../../data/constants';
import { formatDate, formatTime, formatDateShort, formatDateTime, toDateInput } from '../../utils/time';
import './core/admin-core.css';

const STATUS_TABS = ['requested', 'under_review', 'confirmed', 'driver_assigned', 'in_progress', 'completed', 'cancelled', 'rejected'];
const SORTS = {
  smart: 'Upcoming first',
  pickup_asc: 'Pickup — earliest first',
  pickup_desc: 'Pickup — latest first',
  created_desc: 'Recently created',
};

export default function AdminBookings() {
  useTitle('Bookings');
  const db = useDB();
  const user = useCurrentUser();
  const base = usePortalBase();
  const now = useNow(60000);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const status = STATUS_TABS.includes(params.get('status')) ? params.get('status') : '';
  const [q, setQ] = useState(params.get('q') || '');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [type, setType] = useState('');
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [sort, setSort] = useState('smart');
  const canManage = hasPermission(db, user, 'bookings.manage');

  const setStatus = (s) => {
    const next = new URLSearchParams(params);
    if (s) next.set('status', s); else next.delete('status');
    setParams(next, { replace: true });
  };

  const { base: filtered, rows, counts } = useMemo(() => {
    const all = filterBookings(db, { q, dateFrom, dateTo, type, driverId, vehicleId });
    const c = { '': all.length };
    STATUS_TABS.forEach((s) => { c[s] = all.filter((b) => b.status === s).length; });
    let list = status ? all.filter((b) => b.status === status) : [...all];
    const t = (b) => new Date(b.pickupAt).getTime();
    if (sort === 'pickup_desc') list.sort((a, b) => t(b) - t(a));
    else if (sort === 'created_desc') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sort === 'smart') {
      const open = list.filter((b) => OPEN_BOOKING_STATUSES.includes(b.status)).sort((a, b) => t(a) - t(b));
      const closed = list.filter((b) => !OPEN_BOOKING_STATUSES.includes(b.status)).sort((a, b) => t(b) - t(a));
      list = [...open, ...closed];
    }
    return { base: all, rows: list.map((b) => ({ ...b, _attention: needsAttention(db, b, now) })), counts: c };
  }, [db, q, dateFrom, dateTo, type, driverId, vehicleId, status, sort, now]);

  const drivers = db.employees.filter((e) => e.role === 'driver');
  const driverOf = (id) => drivers.find((d) => d.id === id);
  const vehicleOf = (id) => db.vehicles.find((v) => v.id === id);
  const anyFilter = q || dateFrom || dateTo || type || driverId || vehicleId;
  const clear = () => { setQ(''); setDateFrom(''); setDateTo(''); setType(''); setDriverId(''); setVehicleId(''); };

  const tabs = [{ id: '', label: 'All', count: counts[''] }, ...STATUS_TABS.map((s) => ({ id: s, label: BOOKING_STATUS_META[s].label, count: counts[s] }))];

  const columns = [
    {
      key: 'ref', label: 'Reference', render: (b) => (
        <div>
          <div className="cell-main mono">{b.reference}</div>
          <div className="cell-sub">Created {formatDateShort(b.createdAt)}</div>
        </div>
      ),
    },
    {
      key: 'customer', label: 'Customer', render: (b) => (
        <div>
          <div className="cell-main">{b.customer.name}</div>
          <div className="cell-sub">{b.customer.email || b.customer.phone || '—'}</div>
        </div>
      ),
    },
    {
      key: 'pickup', label: 'Pickup', render: (b) => (
        <div className="nowrap">
          <div className="cell-main">{formatDate(b.pickupAt)}</div>
          <div className="cell-sub">{formatTime(b.pickupAt)}</div>
        </div>
      ),
    },
    {
      key: 'route', label: 'Route', render: (b) => {
        const to = b.dropoff.address || (b.type === 'hourly' ? `Hourly hire · ${b.hours} h` : '—');
        return (
          <div className="ac-route" title={`${b.pickup.address} → ${to}`}>
            <span className="truncate">{b.pickup.address}</span>
            <span className="truncate muted"><span className="ac-arrow" aria-hidden="true">→ </span><span className="sr-only">to </span>{to}</span>
          </div>
        );
      },
    },
    { key: 'type', label: 'Type', render: (b) => <span className="small nowrap">{bookingTypeLabel(db, b.type)}</span> },
    {
      key: 'assign', label: 'Driver / vehicle', render: (b) => {
        if (!b.driverId) return OPEN_BOOKING_STATUSES.includes(b.status) ? <Badge tone="danger">Unassigned</Badge> : <span className="muted small">—</span>;
        const d = driverOf(b.driverId);
        const v = vehicleOf(b.vehicleId);
        return (
          <div>
            <div className="cell-main">{d?.name || 'Unknown driver'}</div>
            <div className="cell-sub mono">{v?.registration || '—'}</div>
          </div>
        );
      },
    },
    {
      key: 'status', label: 'Status', render: (b) => (
        <div className="stack-sm" style={{ gap: 4, alignItems: 'flex-start' }}>
          <BookingStatusBadge value={b.status} />
          {b.tripStatus && b.status !== 'completed' && b.status !== 'cancelled' && <TripStatusBadge value={b.tripStatus} />}
        </div>
      ),
    },
    {
      key: 'attention', label: 'Attention', render: (b) => (b._attention ? (
        <span className="ac-attn"><AlertTriangle aria-hidden="true" />{b._attention}</span>
      ) : <span className="sr-only">None</span>),
    },
  ];

  const exportCSV = () => {
    const csv = toCSV(rows, [
      { label: 'Reference', value: 'reference' },
      { label: 'Status', value: (b) => BOOKING_STATUS_META[b.status]?.label },
      { label: 'Created', value: (b) => formatDateTime(b.createdAt) },
      { label: 'Pickup (Melbourne)', value: (b) => formatDateTime(b.pickupAt) },
      { label: 'Type', value: (b) => bookingTypeLabel(db, b.type) },
      { label: 'Customer', value: (b) => b.customer.name },
      { label: 'Customer email', value: (b) => b.customer.email },
      { label: 'Pickup address', value: (b) => b.pickup.address },
      { label: 'Drop-off address', value: (b) => b.dropoff.address },
      { label: 'Passengers', value: 'passengers' },
      { label: 'Driver', value: (b) => driverOf(b.driverId)?.name || '' },
      { label: 'Vehicle', value: (b) => vehicleOf(b.vehicleId)?.registration || '' },
      { label: 'Attention', value: (b) => b._attention || '' },
    ]);
    downloadCSV(`rentel-rexx-bookings-${toDateInput(now)}-PROTOTYPE.csv`, csv);
    toast.info(`Exported ${rows.length} booking${rows.length === 1 ? '' : 's'} (prototype data).`);
  };

  return (
    <div>
      <PageHeader
        title="Bookings"
        subtitle="Review requests, confirm journeys and dispatch drivers. All times are Melbourne time."
        actions={
          <>
            <Button variant="outline" icon={Download} onClick={exportCSV} disabled={!rows.length} title="Exports the filtered rows — prototype demo data">Export CSV</Button>
            {canManage && <Button variant="primary" icon={Plus} to={`${base}/bookings/new`}>New booking</Button>}
          </>
        }
      />
      <Panel flush>
        <div className="ac-tabs-wrap">
          <Tabs tabs={tabs} value={status} onChange={setStatus} label="Filter bookings by status" />
        </div>
        <div className="toolbar" role="search" aria-label="Filter bookings">
          <SearchInput label="Search" placeholder="Reference, customer, address, driver or rego" value={q} onChange={(e) => setQ(e.target.value)} />
          <Field label="Pickup from">
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} max={dateTo || undefined} />
          </Field>
          <Field label="Pickup to">
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} min={dateFrom || undefined} />
          </Field>
          <Field label="Type">
            <Select value={type} onChange={(e) => setType(e.target.value)} placeholder="All types" options={db.settings.bookingTypes.map((t) => ({ value: t.id, label: t.label }))} />
          </Field>
          <Field label="Driver">
            <Select value={driverId} onChange={(e) => setDriverId(e.target.value)} placeholder="All drivers"
              options={[{ value: 'unassigned', label: 'Unassigned' }, ...drivers.map((d) => ({ value: d.id, label: d.name }))]} />
          </Field>
          <Field label="Vehicle">
            <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} placeholder="All vehicles"
              options={db.vehicles.map((v) => ({ value: v.id, label: `${v.registration} · ${v.make}` }))} />
          </Field>
          <Field label="Sort">
            <Select value={sort} onChange={(e) => setSort(e.target.value)} options={SORTS} />
          </Field>
          {anyFilter && <Button variant="ghost" size="sm" icon={X} onClick={clear}>Clear filters</Button>}
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          rowLink={(b) => `${base}/bookings/${b.id}`}
          caption="Bookings"
          empty={
            <EmptyState icon={CalendarSearch} title={filtered.length || anyFilter ? 'No bookings match these filters' : 'No bookings yet'}
              action={anyFilter ? <Button variant="outline" size="sm" onClick={clear}>Clear filters</Button> : canManage ? <Button variant="primary" size="sm" icon={Plus} to={`${base}/bookings/new`}>New booking</Button> : null}>
              {anyFilter || status ? 'Try another status tab or widen the date range.' : 'New website and staff bookings will appear here.'}
            </EmptyState>
          }
        />
        <div className="ac-table-foot">
          <span>Showing {rows.length} of {db.bookings.length} bookings</span>
          <span>CSV export contains prototype demo data only.</span>
        </div>
      </Panel>
    </div>
  );
}
