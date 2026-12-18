import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { useDB, useNow, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, SearchInput, Field, Input, Select, Button, EmptyState, BookingStatusBadge, PunctualityBadge,
} from '../../components/ui';
import { DataTable } from '../../components/ui/DataTable';
import { usePortalBase } from '../../components/ops';
import { filterBookings, punctuality } from '../../services/bookings';
import { BOOKING_STATUS_META, PUNCTUALITY_META } from '../../data/constants';
import { formatDateTime, toDateInput } from '../../utils/time';
import { useLookups, ArrivalCell, dateIn } from './shared';
import './support.css';

export default function SupportBookings() {
  useTitle('Booking monitoring');
  const db = useDB();
  const now = useNow();
  const base = usePortalBase();
  const L = useLookups(db);
  const grace = db.settings.gracePeriodMinutes;
  const today = toDateInput(now);
  const [f, setF] = useState({ q: '', dateFrom: today, dateTo: dateIn(7, now), driverId: '', status: '', punct: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const range = (from, to) => setF((x) => ({ ...x, dateFrom: from, dateTo: to }));

  const rows = useMemo(() => {
    const list = filterBookings(db, { q: f.q, status: f.status, dateFrom: f.dateFrom, dateTo: f.dateTo, driverId: f.driverId });
    return list
      .map((b) => ({ ...b, _p: punctuality(b, grace, now) }))
      .filter((b) => !f.punct || b._p.key === f.punct);
  }, [db, f, grace, now]);

  const drivers = db.employees.filter((e) => e.role === 'driver');
  const preset = f.dateFrom === today && f.dateTo === today ? 'today' : f.dateFrom === today && f.dateTo === dateIn(6, now) ? 'week' : !f.dateFrom && !f.dateTo ? 'all' : '';

  const columns = [
    { key: 'ref', label: 'Reference', render: (b) => <span className="cell-main mono">{b.reference}</span> },
    { key: 'customer', label: 'Customer', render: (b) => <span>{b.customer.name}</span> },
    { key: 'pickup', label: 'Scheduled pickup', render: (b) => <span className="nowrap">{formatDateTime(b.pickupAt)}</span> },
    { key: 'arrival', label: 'Recorded arrival', render: (b) => <ArrivalCell booking={b} /> },
    { key: 'punct', label: 'Punctuality', render: (b) => <PunctualityBadge value={b._p.key} minutes={b._p.minutes} overdue={b._p.overdue} /> },
    { key: 'driver', label: 'Driver', render: (b) => (b.driverId ? L.emp[b.driverId]?.name : <span className="muted">Unassigned</span>) },
    { key: 'status', label: 'Status', render: (b) => <BookingStatusBadge value={b.status} /> },
  ];

  return (
    <div className="stack-lg">
      <PageHeader title="Booking monitoring" subtitle="Follow pickups and punctuality to support customers. Read-only — booking changes are made by operations." />
      <Panel flush>
        <form className="toolbar" role="search" aria-label="Filter bookings" onSubmit={(e) => e.preventDefault()}>
          <SearchInput label="Search" placeholder="Reference, customer, driver or vehicle" value={f.q} onChange={set('q')} />
          <Field label="From"><Input type="date" value={f.dateFrom} onChange={set('dateFrom')} /></Field>
          <Field label="To"><Input type="date" value={f.dateTo} min={f.dateFrom || undefined} onChange={set('dateTo')} /></Field>
          <div className="rr-quick" role="group" aria-label="Quick date ranges">
            <Button size="sm" variant={preset === 'today' ? 'primary' : 'outline'} aria-pressed={preset === 'today'} onClick={() => range(today, today)}>Today</Button>
            <Button size="sm" variant={preset === 'week' ? 'primary' : 'outline'} aria-pressed={preset === 'week'} onClick={() => range(today, dateIn(6, now))}>This week</Button>
            <Button size="sm" variant={preset === 'all' ? 'primary' : 'outline'} aria-pressed={preset === 'all'} onClick={() => range('', '')}>All</Button>
          </div>
          <Field label="Driver">
            <Select value={f.driverId} onChange={set('driverId')} placeholder="All drivers"
              options={[{ value: 'unassigned', label: 'Unassigned' }, ...drivers.map((d) => ({ value: d.id, label: d.name }))]} />
          </Field>
          <Field label="Status">
            <Select value={f.status} onChange={set('status')} placeholder="All statuses" options={[{ value: 'open', label: 'All open' }, ...Object.entries(BOOKING_STATUS_META).map(([value, m]) => ({ value, label: m.label }))]} />
          </Field>
          <Field label="Punctuality">
            <Select value={f.punct} onChange={set('punct')} placeholder="Any" options={PUNCTUALITY_META} />
          </Field>
        </form>
        <div className="rr-hint">
          <Info aria-hidden="true" />
          <span>Grace period: <strong>{grace} min</strong> after the scheduled pickup counts as on time. Arrival is driver-entered where available, otherwise from sample GPS data (not live tracking).</span>
          <span aria-live="polite" className="strong" style={{ marginLeft: 'auto' }}>{rows.length} booking{rows.length === 1 ? '' : 's'}</span>
        </div>
        <DataTable
          caption="Bookings matching filters"
          columns={columns}
          rows={rows}
          rowLink={(b) => `${base}/bookings/${b.id}`}
          empty={<EmptyState title="No bookings match">Try a wider date range or clear filters.</EmptyState>}
        />
      </Panel>
    </div>
  );
}
