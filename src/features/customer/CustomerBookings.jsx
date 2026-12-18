import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarPlus, CalendarX2 } from 'lucide-react';
import { PageHeader, Panel, Tabs, DataTable, BookingStatusBadge, Button, Field, Input, EmptyState, Badge } from '../../components/ui';
import { RouteLine, bookingTypeLabel } from '../../components/ops';
import { useTitle } from '../../hooks/useData';
import { formatDate, formatTime, toDateInput } from '../../utils/time';
import { useCustomerData, firstName, UPCOMING, PENDING, CLOSED } from './shared';

const TABS = [
  { id: 'upcoming', label: 'Upcoming', test: (b) => UPCOMING.includes(b.status) },
  { id: 'pending', label: 'Pending requests', test: (b) => PENDING.includes(b.status) },
  { id: 'completed', label: 'Completed', test: (b) => b.status === 'completed' },
  { id: 'cancelled', label: 'Cancelled', test: (b) => CLOSED.includes(b.status) },
  { id: 'all', label: 'All', test: () => true },
];

export default function CustomerBookings() {
  useTitle('My bookings');
  const { db, bookings, ratedIds } = useCustomerData();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'upcoming';
  const from = params.get('from') || '';
  const to = params.get('to') || '';

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  const inRange = (b) => {
    const d = toDateInput(b.pickupAt);
    return (!from || d >= from) && (!to || d <= to);
  };
  const tabs = TABS.map((t) => ({ id: t.id, label: t.label, count: bookings.filter((b) => t.test(b) && inRange(b)).length }));
  const rows = useMemo(() => {
    const test = TABS.find((t) => t.id === tab).test;
    const list = bookings.filter((b) => test(b) && inRange(b));
    // Upcoming/pending: soonest first; history: most recent first.
    return ['upcoming', 'pending'].includes(tab) ? [...list].sort((a, b) => a.pickupAt.localeCompare(b.pickupAt)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, tab, from, to]);

  const columns = [
    { key: 'when', label: 'Pickup', render: (b) => (
      <div>
        <div className="cell-main">{formatDate(b.pickupAt)}</div>
        <div className="cell-sub">{formatTime(b.pickupAt)} · <span className="mono">{b.reference}</span></div>
      </div>
    ) },
    { key: 'route', label: 'Journey', render: (b) => (
      <div style={{ maxWidth: 420, textAlign: 'left' }}>
        <RouteLine booking={b} compact />
        <div className="cell-sub mt-2">{bookingTypeLabel(db, b.type)} · {b.passengers} passenger{b.passengers > 1 ? 's' : ''}</div>
      </div>
    ) },
    { key: 'driver', label: 'Chauffeur', render: (b) => {
      const d = db.employees.find((e) => e.id === b.driverId);
      return d && !CLOSED.includes(b.status) ? firstName(d.name) : <span className="muted">—</span>;
    } },
    { key: 'status', label: 'Status', render: (b) => (
      <div className="cluster" style={{ justifyContent: 'flex-end' }}>
        <BookingStatusBadge value={b.status} customer />
        {b.status === 'completed' && !ratedIds.has(b.id) && <Badge tone="gold" noDot>Awaiting your rating</Badge>}
      </div>
    ) },
  ];

  const emptyText = {
    upcoming: 'You have no confirmed upcoming trips.',
    pending: 'No requests are waiting for confirmation.',
    completed: 'Completed trips will appear here.',
    cancelled: 'No cancelled or declined bookings.',
    all: 'You have not made any bookings yet.',
  }[tab];

  return (
    <div className="stack">
      <PageHeader
        title="My bookings"
        subtitle="Every request you have made with Rentel Rexx, from request to completed trip."
        actions={<Button variant="primary" icon={CalendarPlus} to="/book">Book a Ride</Button>}
      />
      <Panel flush>
        <div style={{ padding: '0 var(--sp-3)' }}>
          <Tabs tabs={tabs} value={tab} onChange={(id) => update({ tab: id })} label="Booking groups" />
        </div>
        <div className="filter-row" role="group" aria-label="Filter by pickup date">
          <Field label="From date">
            <Input type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} />
          </Field>
          <Field label="To date">
            <Input type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} />
          </Field>
          {(from || to) && <Button variant="ghost" size="sm" onClick={() => update({ from: '', to: '' })}>Clear dates</Button>}
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          rowLink={(b) => `/account/bookings/${b.id}`}
          caption="Your bookings"
          empty={
            <EmptyState icon={CalendarX2} title={from || to ? 'No bookings in this date range' : 'Nothing here yet'} action={!from && !to && tab !== 'cancelled' ? <Button variant="primary" to="/book">Book a Ride</Button> : undefined}>
              {from || to ? 'Try widening or clearing the date filter.' : emptyText}
            </EmptyState>
          }
        />
      </Panel>
      <p className="xs muted">Times are shown in Melbourne time. Bookings are demo requests stored in this browser.</p>
    </div>
  );
}
