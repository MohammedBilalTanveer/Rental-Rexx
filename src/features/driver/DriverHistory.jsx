import { useMemo, useState } from 'react';
import { History, MessageSquareHeart } from 'lucide-react';
import { PageHeader, Panel, Stat, Field, Input, Button, Select, EmptyState, Stars } from '../../components/ui';
import { useNow, useTitle } from '../../hooks/useData';
import { formatDate, formatDateTime, toDateInput } from '../../utils/time';
import { useDriverData, TripTile } from './shared';
import './driver.css';

export default function DriverHistory() {
  useTitle('Trip history');
  const now = useNow(60000);
  const { db, user, completed, cancelled } = useDriverData(now);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [kind, setKind] = useState('all');

  const inRange = (iso) => {
    const d = toDateInput(iso);
    return (!from || d >= from) && (!to || d <= to);
  };
  const past = useMemo(() => {
    const all = kind === 'completed' ? completed : kind === 'cancelled' ? cancelled : [...completed, ...cancelled];
    return all.filter((b) => inRange(b.pickupAt)).sort((a, b) => b.pickupAt.localeCompare(a.pickupAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completed, cancelled, from, to, kind]);
  const counts = {
    completed: completed.filter((b) => inRange(b.pickupAt)).length,
    cancelled: cancelled.filter((b) => inRange(b.pickupAt)).length,
  };
  const ratings = useMemo(
    () => (user ? db.ratings.filter((r) => r.driverId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []),
    [db, user]
  );
  const withComments = ratings.filter((r) => r.comment);

  return (
    <div className="drv">
      <PageHeader title="Trip history" subtitle="Your completed and closed trips." />

      <div className="drv-stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
        <Stat label="Completed" value={counts.completed} meta={from || to ? 'in selected dates' : 'all time'} />
        <Stat label="Cancelled / no-show" value={counts.cancelled} meta={from || to ? 'in selected dates' : 'all time'} />
        <Stat label="Feedback received" value={ratings.length} meta="from passengers" />
      </div>

      <Panel flush>
        <div className="toolbar" role="group" aria-label="Filter history">
          <Field label="Show">
            <Select value={kind} onChange={(e) => setKind(e.target.value)} options={[{ value: 'all', label: 'All past trips' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled / no-show' }]} />
          </Field>
          <Field label="From date">
            <Input type="date" value={from} max={to || toDateInput(now)} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To date">
            <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </Field>
          {(from || to || kind !== 'all') && <Button variant="ghost" size="sm" onClick={() => { setFrom(''); setTo(''); setKind('all'); }}>Clear</Button>}
        </div>
        <div className="panel-body">
          {past.length ? (
            <ul className="trip-list">
              {past.map((b) => <li key={b.id}><TripTile booking={b} /></li>)}
            </ul>
          ) : (
            <EmptyState icon={History} title="No past trips found">{from || to ? 'Try a different date range.' : 'Completed trips will appear here.'}</EmptyState>
          )}
        </div>
      </Panel>

      <Panel title="Passenger feedback">
        {ratings.length ? (
          <div className="stack">
            <p className="small muted mb-0">Kind words and suggestions from your passengers. Feedback is shared to help every trip go smoothly.</p>
            <ul className="list">
              {(withComments.length ? withComments : ratings).slice(0, 12).map((r) => {
                const b = db.bookings.find((x) => x.id === r.bookingId);
                return (
                  <li key={r.id} style={{ paddingLeft: 0, paddingRight: 0 }}>
                    <div className="stack-sm" style={{ gap: 4 }}>
                      <div className="row-between">
                        <Stars value={r.score} />
                        <span className="xs muted">{b ? `${b.reference} · ${formatDate(b.pickupAt)}` : formatDateTime(r.createdAt)}</span>
                      </div>
                      {r.comment ? <p className="small mb-0">“{r.comment}”</p> : <p className="small muted mb-0">No comment left.</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <EmptyState icon={MessageSquareHeart} title="No feedback yet">Passenger ratings for your completed trips will appear here.</EmptyState>
        )}
      </Panel>
    </div>
  );
}
