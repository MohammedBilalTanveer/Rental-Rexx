import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Clock, CalendarCheck, CheckCircle2, Bell, ArrowRight, Star } from 'lucide-react';
import { Button, Panel, Stat, EmptyState, BookingStatusBadge, DemoNotice } from '../../components/ui';
import { RouteLine, TripMeta } from '../../components/ops';
import { useNow, useTitle } from '../../hooks/useData';
import { notificationsFor } from '../../services/support';
import { formatDate, formatTime, formatRelative, melParts } from '../../utils/time';
import { photoUrl } from '../../assets/media';
import { useCustomerData, firstName, ChauffeurBox, BookingRow, UPCOMING, PENDING } from './shared';

export default function CustomerDashboard() {
  useTitle('My Rentel Rexx');
  const now = useNow(60000);
  const { db, user, bookings, ratedIds } = useCustomerData();

  const data = useMemo(() => {
    const pending = bookings.filter((b) => PENDING.includes(b.status)).sort((a, b) => a.pickupAt.localeCompare(b.pickupAt));
    const upcoming = bookings.filter((b) => UPCOMING.includes(b.status)).sort((a, b) => {
      if (a.status === 'in_progress' && b.status !== 'in_progress') return -1;
      if (b.status === 'in_progress' && a.status !== 'in_progress') return 1;
      return a.pickupAt.localeCompare(b.pickupAt);
    });
    const completed = bookings.filter((b) => b.status === 'completed');
    return { pending, upcoming, completed, next: upcoming[0] || null };
  }, [bookings]);
  const notes = useMemo(() => (user ? notificationsFor(db, user.id).slice(0, 4) : []), [db, user]);
  if (!user) return null;

  const hour = melParts(now).h;
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const next = data.next;

  return (
    <div className="stack-lg">
      <section className="cx-hero" aria-labelledby="cx-welcome">
        <img src={photoUrl('sedanNight', 1400)} alt="" />
        <div>
          <span className="eyebrow">My Rentel Rexx</span>
          <h1 id="cx-welcome">{greet}, {firstName(user.name)}.</h1>
          <p>Follow your booking requests, see your chauffeur once assigned, and get help with any trip.</p>
        </div>
        <Button variant="gold" size="lg" icon={CalendarPlus} to="/book">Book a Ride</Button>
      </section>

      <div className="cx-stats">
        <Stat label="Pending requests" value={data.pending.length} meta="Awaiting confirmation" icon={Clock} to="/account/bookings?tab=pending" accent={data.pending.length > 0} />
        <Stat label="Upcoming trips" value={data.upcoming.length} meta="Confirmed with Rentel Rexx" icon={CalendarCheck} to="/account/bookings?tab=upcoming" />
        <Stat label="Completed trips" value={data.completed.length} meta="All time" icon={CheckCircle2} to="/account/bookings?tab=completed" />
      </div>

      <div className="split">
        <div className="stack-lg">
          <Panel
            title="Your next trip"
            actions={next && <Button size="sm" variant="ghost" to={`/account/bookings/${next.id}`} iconRight={ArrowRight}>Details</Button>}
          >
            {next ? (
              <div className="trip-card">
                <div className="trip-card-top">
                  <div className="trip-when">
                    <small>{formatDate(next.pickupAt)} · {formatRelative(next.pickupAt, now)}</small>
                    {formatTime(next.pickupAt)} <span className="small muted" style={{ fontFamily: 'var(--font-sans)' }}>Melbourne time</span>
                  </div>
                  <BookingStatusBadge value={next.status} customer />
                </div>
                <RouteLine booking={next} />
                <TripMeta booking={next} />
                <ChauffeurBox booking={next} />
                <div className="xs muted">Reference <span className="mono">{next.reference}</span></div>
              </div>
            ) : (
              <EmptyState icon={CalendarCheck} title="No confirmed trips yet" action={<Button variant="primary" to="/book" icon={CalendarPlus}>Book a Ride</Button>}>
                {data.pending.length ? 'Your requests are being reviewed. Confirmed trips will appear here.' : 'When Rentel Rexx confirms a booking, it will appear here.'}
              </EmptyState>
            )}
          </Panel>

          <Panel title="Pending requests" flush actions={data.pending.length > 0 && <Button size="sm" variant="ghost" to="/account/bookings?tab=pending">View all</Button>}>
            {data.pending.length ? (
              <ul className="list cx-list">
                {data.pending.slice(0, 4).map((b) => <li key={b.id}><BookingRow booking={b} /></li>)}
              </ul>
            ) : (
              <p className="muted small panel-body mb-0">No requests awaiting confirmation.</p>
            )}
          </Panel>

          <Panel title="Recent completed trips" flush actions={data.completed.length > 0 && <Button size="sm" variant="ghost" to="/account/bookings?tab=completed">View all</Button>}>
            {data.completed.length ? (
              <ul className="list cx-list">
                {data.completed.slice(0, 4).map((b) => (
                  <li key={b.id}>
                    <BookingRow
                      booking={b}
                      action={!ratedIds.has(b.id) && <Button size="sm" variant="gold" icon={Star} to={`/account/bookings/${b.id}#rate`}>Rate trip</Button>}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small panel-body mb-0">Completed trips will appear here.</p>
            )}
          </Panel>
        </div>

        <div className="stack-lg">
          <Panel title="Latest updates" flush actions={<Button size="sm" variant="ghost" to="/account/notifications">All</Button>}>
            {notes.length ? (
              <ul className="list">
                {notes.map((n) => (
                  <li key={n.id}>
                    <Link to={n.link || '/account/notifications'} className="list-link" style={{ alignItems: 'flex-start' }}>
                      <Bell size={16} aria-hidden="true" style={{ color: n.read ? 'var(--subtle)' : 'var(--gold-600)', marginTop: 3, flexShrink: 0 }} />
                      <span className="flex-1">
                        <span className={`small ${n.read ? '' : 'strong'}`} style={{ display: 'block' }}>{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span>
                        <span className="xs muted" style={{ display: 'block' }}>{n.body}</span>
                        <span className="xs subtle">{formatRelative(n.at, now)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small panel-body mb-0">No notifications yet.</p>
            )}
          </Panel>
          <Panel title="Need help?">
            <p className="small muted">Questions about a booking, lost property or feedback? Our support team can help.</p>
            <div className="cluster">
              <Button size="sm" variant="primary" to="/account/support?new=1">New support request</Button>
              <Button size="sm" variant="outline" to="/account/support">My requests</Button>
            </div>
          </Panel>
          <DemoNotice>Bookings you submit are demo requests stored in this browser only — nothing is sent to Rentel Rexx.</DemoNotice>
        </div>
      </div>
    </div>
  );
}
