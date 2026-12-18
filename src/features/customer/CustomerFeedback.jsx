import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageSquareHeart } from 'lucide-react';
import { PageHeader, Panel, Stars, EmptyState, Button } from '../../components/ui';
import { RouteLine } from '../../components/ops';
import { useTitle } from '../../hooks/useData';
import { formatDate, formatDateTime } from '../../utils/time';
import { useCustomerData, RateTripForm } from './shared';

export default function CustomerFeedback() {
  useTitle('Ratings & feedback');
  const { db, bookings, ratings, ratedIds } = useCustomerData();
  const awaiting = useMemo(() => bookings.filter((b) => b.status === 'completed' && !ratedIds.has(b.id)), [bookings, ratedIds]);
  const submitted = useMemo(() => [...ratings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [ratings]);

  return (
    <div className="stack-lg">
      <PageHeader title="Ratings & feedback" subtitle="Your feedback helps Rentel Rexx look after every passenger." />

      <Panel title={`Awaiting your rating${awaiting.length ? ` (${awaiting.length})` : ''}`}>
        {awaiting.length ? (
          <div className="grid-2">
            {awaiting.map((b) => (
              <div key={b.id} className="rate-card">
                <div className="row-between">
                  <Link to={`/account/bookings/${b.id}`} className="small strong" style={{ textDecoration: 'underline', textDecorationColor: 'var(--gold-400)' }}>
                    {formatDate(b.pickupAt)}
                  </Link>
                  <span className="xs muted mono">{b.reference}</span>
                </div>
                <RouteLine booking={b} compact />
                <RateTripForm booking={b} compact />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Star} title="You’re all caught up">Completed trips you haven’t rated yet will appear here.</EmptyState>
        )}
      </Panel>

      <Panel title="Your submitted ratings" flush>
        {submitted.length ? (
          <ul className="list">
            {submitted.map((r) => {
              const b = db.bookings.find((x) => x.id === r.bookingId);
              return (
                <li key={r.id}>
                  <div className="row-between" style={{ alignItems: 'flex-start' }}>
                    <div className="stack-sm" style={{ gap: 4, minWidth: 0, flex: 1 }}>
                      <Stars value={r.score} />
                      {r.comment ? <p className="small mb-0">“{r.comment}”</p> : <p className="small muted mb-0">No comment.</p>}
                      <span className="xs muted">Rated {formatDateTime(r.createdAt)}</span>
                    </div>
                    {b && (
                      <Button size="sm" variant="ghost" to={`/account/bookings/${b.id}`}>
                        {b.reference} · {formatDate(b.pickupAt)}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="panel-body">
            <EmptyState icon={MessageSquareHeart} title="No ratings yet" action={<Button variant="outline" to="/account/bookings?tab=completed">View completed trips</Button>}>
              After a completed trip you can rate your chauffeur and vehicle.
            </EmptyState>
          </div>
        )}
      </Panel>
    </div>
  );
}
