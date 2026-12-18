import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, FlagOff, ClipboardCheck, Star, Info } from 'lucide-react';
import { useDB, useCurrentUser, useAction, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, SearchInput, Field, Input, Select, Checkbox, Button, Badge, Stars, Modal, Notice, EmptyState, Textarea, useToast,
} from '../../components/ui';
import { DataTable } from '../../components/ui/DataTable';
import { usePortalBase } from '../../components/ops';
import { toggleRatingFlag, addRatingReview } from '../../services/support';
import { ratingSummary, driverPunctuality, inRange } from '../../services/reports';
import { hasPermission } from '../../services/settings';
import { actorOf } from '../../services/core';
import { formatDate, formatDateTime } from '../../utils/time';
import { useLookups, REVIEW_OUTCOMES } from './shared';
import './support.css';

function ReviewModal({ rating: r, onClose }) {
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const L = useLookups(db);
  const live = db.ratings.find((x) => x.id === r.id) || r;
  const [text, setText] = useState('');
  const [outcome, setOutcome] = useState(live.reviewOutcome || '');
  const [run, { loading, error }] = useAction(() => addRatingReview(r.id, { text, outcome: outcome !== live.reviewOutcome ? outcome : '' }, actorOf(user)), {
    success: 'Review saved', toast, onDone: () => setText(''),
  });
  const b = L.bk[live.bookingId];
  return (
    <Modal
      open
      drawer
      onClose={onClose}
      title="Service review"
      description={`${b?.reference || 'Booking'} · ${live.score}★ · ${L.emp[live.driverId]?.name || 'Driver —'}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button variant="primary" loading={loading} disabled={!text.trim() && (!outcome || outcome === live.reviewOutcome)} onClick={() => run()}>Save review</Button>
        </>
      }
    >
      <div className="stack">
        <div className="stack-sm">
          <Stars value={live.score} />
          <p className="mb-0">{live.comment || <span className="muted">No comment left.</span>}</p>
          <span className="xs muted">{formatDateTime(live.createdAt)} · {L.cus[live.customerId]?.name || 'Customer'}</span>
        </div>
        <div>
          <h3 className="small strong mb-2">Review history</h3>
          {live.reviewNotes?.length ? (
            <ul className="rr-review-notes">
              {live.reviewNotes.map((n, i) => (
                <li key={i}><div>{n.text}</div><div className="xs muted">{formatDateTime(n.at)} · {n.by}</div></li>
              ))}
            </ul>
          ) : <p className="muted small mb-0">No review notes yet.</p>}
          {live.reviewOutcome && <p className="small mt-2 mb-0">Current outcome: <Badge tone="info" noDot>{REVIEW_OUTCOMES[live.reviewOutcome] || live.reviewOutcome}</Badge></p>}
        </div>
        <Field label="Outcome" hint="Choosing an outcome other than 'Pending review' clears the follow-up flag.">
          <Select value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="No outcome yet" options={REVIEW_OUTCOMES} />
        </Field>
        <Field label="Review note" optional error={error}>
          <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="What was found and what was done (internal)" />
        </Field>
        <p className="xs muted mb-0">Reviews focus on service quality and customer care. Do not use individual ratings to penalise employees.</p>
      </div>
    </Modal>
  );
}

function FlagButton({ rating: r }) {
  const user = useCurrentUser();
  const toast = useToast();
  const [run, { loading }] = useAction(() => toggleRatingFlag(r.id, actorOf(user)), { success: (x) => (x.flagged ? 'Flagged for follow-up' : 'Flag removed'), toast });
  return (
    <Button size="sm" variant={r.flagged ? 'danger' : 'ghost'} icon={r.flagged ? FlagOff : Flag} loading={loading} onClick={() => run()} aria-pressed={r.flagged}>
      {r.flagged ? 'Unflag' : 'Flag'}
    </Button>
  );
}

export default function SupportRatings() {
  useTitle('Ratings & quality');
  const db = useDB();
  const user = useCurrentUser();
  const base = usePortalBase();
  const L = useLookups(db);
  const canReview = hasPermission(db, user, 'ratings.review');
  const [f, setF] = useState({ driverId: '', vehicleId: '', q: '', from: '', to: '', score: '', flagged: false });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const [reviewing, setReviewing] = useState(null);

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return db.ratings
      .filter((r) => !f.driverId || r.driverId === f.driverId)
      .filter((r) => !f.vehicleId || r.vehicleId === f.vehicleId)
      .filter((r) => !f.score || r.score === Number(f.score))
      .filter((r) => !f.flagged || r.flagged)
      .filter((r) => inRange(r.createdAt, f.from, f.to))
      .filter((r) => !q || (L.bk[r.bookingId]?.reference || '').toLowerCase().includes(q))
      .sort((a, b) => Number(b.flagged) - Number(a.flagged) || b.createdAt.localeCompare(a.createdAt));
  }, [db, f, L]);

  const summary = useMemo(() => ratingSummary(rows), [rows]);
  const punct = useMemo(() => driverPunctuality(db, db.bookings).filter((d) => d.trips > 0 || d.driver.status === 'active').map((d) => ({ ...d, id: d.driver.id })), [db]);
  const maxDist = Math.max(1, ...summary.dist.map((d) => d.count));
  const filtersActive = f.driverId || f.vehicleId || f.q || f.from || f.to || f.score || f.flagged;

  const punctColumns = [
    { key: 'driver', label: 'Driver', render: (d) => <span className="cell-main">{d.driver.name}</span> },
    { key: 'trips', label: 'Measured trips', render: (d) => d.trips },
    { key: 'early', label: 'Early', render: (d) => d.early },
    { key: 'on_time', label: 'On time', render: (d) => d.on_time },
    { key: 'delayed', label: 'Delayed', render: (d) => d.delayed },
    { key: 'nr', label: 'Not recorded', render: (d) => d.not_recorded },
    { key: 'rate', label: 'On-time rate', render: (d) => (d.onTimeRate === null ? '—' : `${d.onTimeRate}%`) },
    { key: 'rating', label: 'Avg rating', render: (d) => (d.avgRating === null ? '—' : `${d.avgRating} (${d.ratingCount})`) },
    { key: 'sample', label: 'Sample', render: (d) => (d.smallSample ? <Badge tone="warn">Small sample</Badge> : <Badge tone="neutral" noDot>5+ trips</Badge>) },
  ];

  return (
    <div className="stack-lg">
      <PageHeader title="Ratings & quality" subtitle="Customer feedback and follow-up. Use these insights to improve service, not to rank employees." />

      <div className="grid-3">
        <Panel title="Average rating">
          <div className="row" style={{ alignItems: 'flex-end', gap: 12 }}>
            <span className="rr-score-big">{summary.avg ?? '—'}</span>
            <div className="stack-sm" style={{ gap: 2 }}>
              <Stars value={summary.avg || 0} label={summary.avg ? `Average ${summary.avg} out of 5` : 'No ratings'} />
              <span className="xs muted">{summary.count} rating{summary.count === 1 ? '' : 's'}{filtersActive ? ' (filtered)' : ''}</span>
            </div>
          </div>
        </Panel>
        <Panel title="Distribution">
          <div role="list" aria-label="Rating distribution">
            {[...summary.dist].reverse().map((d) => (
              <div key={d.score} className="hbar rr-hbar" role="listitem" aria-label={`${d.score} stars: ${d.count}`}>
                <span className="row" style={{ gap: 4 }}>{d.score} <Star size={12} aria-hidden="true" /></span>
                <div className="hbar-track"><div className="hbar-fill" style={{ width: `${(d.count / maxDist) * 100}%` }} /></div>
                <span className="text-right strong">{d.count}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Flagged for follow-up">
          <div className="rr-score-big">{summary.flagged}</div>
          <p className="xs muted mb-0 mt-2">Ratings of 2★ or less are flagged automatically. Recording an outcome clears the flag.</p>
          {!f.flagged && summary.flagged > 0 && <Button className="mt-2" size="sm" variant="outline" onClick={() => setF((x) => ({ ...x, flagged: true }))}>Show flagged only</Button>}
        </Panel>
      </div>

      <Panel flush title="Feedback" actions={<span className="xs muted" aria-live="polite">{rows.length} shown</span>}>
        <form className="toolbar" role="search" aria-label="Filter ratings" onSubmit={(e) => e.preventDefault()}>
          <SearchInput label="Booking reference" placeholder="e.g. RRX-…" value={f.q} onChange={set('q')} />
          <Field label="Driver"><Select value={f.driverId} onChange={set('driverId')} placeholder="All drivers" options={db.employees.filter((e) => e.role === 'driver').map((d) => ({ value: d.id, label: d.name }))} /></Field>
          <Field label="Vehicle"><Select value={f.vehicleId} onChange={set('vehicleId')} placeholder="All vehicles" options={db.vehicles.map((v) => ({ value: v.id, label: v.registration }))} /></Field>
          <Field label="From"><Input type="date" value={f.from} onChange={set('from')} /></Field>
          <Field label="To"><Input type="date" value={f.to} min={f.from || undefined} onChange={set('to')} /></Field>
          <Field label="Score"><Select value={f.score} onChange={set('score')} placeholder="Any" options={[5, 4, 3, 2, 1].map((s) => ({ value: String(s), label: `${s} star${s > 1 ? 's' : ''}` }))} /></Field>
          <Checkbox label="Flagged only" checked={f.flagged} onChange={set('flagged')} />
        </form>
        {rows.length ? (
          <ul className="list">
            {rows.map((r) => {
              const b = L.bk[r.bookingId];
              const v = L.veh[r.vehicleId];
              return (
                <li key={r.id} className={`rr-rating${r.flagged ? ' flagged' : ''}`}>
                  <div className="rr-main">
                    <div className="cluster">
                      <Stars value={r.score} />
                      <strong className="small">{r.score}/5</strong>
                      {r.flagged && <Badge tone="danger">Flagged</Badge>}
                      {r.reviewOutcome && <Badge tone="info" noDot>{REVIEW_OUTCOMES[r.reviewOutcome] || r.reviewOutcome}</Badge>}
                      {r.reviewNotes?.length > 0 && <span className="xs muted">{r.reviewNotes.length} note{r.reviewNotes.length > 1 ? 's' : ''}</span>}
                    </div>
                    <p className="rr-comment">{r.comment || <span className="muted">No comment left.</span>}</p>
                    <div className="xs muted">
                      {b ? <Link to={`${base}/bookings/${b.id}`} className="mono">{b.reference}</Link> : 'Booking removed'}
                      {' · '}{L.emp[r.driverId]?.name || 'Driver —'}{' · '}{v ? v.registration : 'Vehicle —'}{' · '}{formatDate(r.createdAt)}
                    </div>
                  </div>
                  {canReview && (
                    <div className="cluster">
                      <FlagButton rating={r} />
                      <Button size="sm" variant="outline" icon={ClipboardCheck} onClick={() => setReviewing(r)}>Review</Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={Star} title="No ratings match">Ratings appear after customers rate completed trips.</EmptyState>
        )}
      </Panel>

      <Panel flush title="Punctuality summary by driver">
        <div className="panel-body" style={{ paddingBottom: 0 }}>
          <Notice tone="warn" icon={Info} title="Small samples — do not rank or penalise employees on this data.">
            Figures come from driver-entered or sample GPS arrival times on demo bookings. Rows marked “Small sample” have fewer than 5 measured arrivals.
          </Notice>
        </div>
        <DataTable caption="Driver punctuality summary" columns={punctColumns} rows={punct} empty={<EmptyState title="No drivers" />} />
      </Panel>

      {reviewing && <ReviewModal rating={reviewing} onClose={() => setReviewing(null)} />}
    </div>
  );
}
