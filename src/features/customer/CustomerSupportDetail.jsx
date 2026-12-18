import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SearchX, Send } from 'lucide-react';
import { PageHeader, Panel, TicketStatusBadge, KV, Button, Field, Textarea, EmptyState, Notice, useToast } from '../../components/ui';
import { useAction, useTitle } from '../../hooks/useData';
import { customerReply } from '../../services/support';
import { TICKET_CATEGORIES } from '../../data/constants';
import { formatDateTime } from '../../utils/time';
import { useCustomerData } from './shared';

export default function CustomerSupportDetail() {
  const { id } = useParams();
  const { db, user } = useCustomerData();
  const toast = useToast();
  const t = useMemo(() => db.tickets.find((x) => (x.id === id || x.reference === id) && user && x.customerId === user.id) || null, [db, id, user]);
  useTitle(t ? `Support ${t.reference}` : 'Support request not found');
  const [text, setText] = useState('');
  const [run, { loading, error }] = useAction(() => customerReply(t.id, text, user), { toast, success: 'Message sent to Rentel Rexx support.', onDone: () => setText('') });

  if (!t) {
    return (
      <div className="stack">
        <PageHeader title="Support request not found" breadcrumb={[{ label: 'Support requests', to: '/account/support' }, { label: 'Not found' }]} />
        <Panel>
          <EmptyState icon={SearchX} title="We couldn’t find this request" action={<Button variant="primary" to="/account/support">Back to support requests</Button>}>
            It may belong to a different account.
          </EmptyState>
        </Panel>
      </div>
    );
  }

  const booking = db.bookings.find((b) => b.id === t.bookingId && b.customerId === user.id);
  const entries = t.activity.filter((a) => a.internal === false);
  const closed = t.status === 'closed';

  return (
    <div className="stack-lg">
      <PageHeader
        breadcrumb={[{ label: 'Support requests', to: '/account/support' }, { label: t.reference }]}
        title={t.subject}
        subtitle={<><span className="mono">{t.reference}</span> · opened {formatDateTime(t.createdAt)}</>}
        actions={<TicketStatusBadge value={t.status} />}
      />
      <div className="split">
        <Panel title="Conversation">
          <ul className="convo">
            <li className="mine">
              <div className="who">You</div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{t.description}</div>
              <div className="xs">{formatDateTime(t.createdAt)}</div>
            </li>
            {entries.filter((a) => a.type !== 'created').map((a) => {
              if (a.type === 'status') return <li key={a.id} className="system">{a.text} · {formatDateTime(a.at)}</li>;
              const mine = a.by?.id === user.id;
              return (
                <li key={a.id} className={mine ? 'mine' : ''}>
                  <div className="who">{mine ? 'You' : `${a.by?.name?.split(' ')[0] || 'Rentel Rexx'} · Rentel Rexx support`}</div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{a.text}</div>
                  <div className="xs muted">{formatDateTime(a.at)}</div>
                </li>
              );
            })}
          </ul>
          {entries.length <= 1 && <p className="small muted mt-4 mb-0">Our support team has received your request and will reply here.</p>}

          <hr />
          {closed ? (
            <Notice tone="neutral">This request is closed. If you need more help, please <Link to="/account/support?new=1" style={{ textDecoration: 'underline' }}>open a new support request</Link>.</Notice>
          ) : (
            <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); run(); }}>
              <Field label="Reply to support" error={error}>
                <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message…" maxLength={2000} />
              </Field>
              <div className="row-between">
                <span className="xs muted">{t.status === 'resolved' ? 'Replying will reopen this request.' : 'We’ll reply here and via your preferred contact method.'}</span>
                <Button type="submit" variant="primary" icon={Send} loading={loading} disabled={!text.trim()}>Send</Button>
              </div>
            </form>
          )}
        </Panel>

        <Panel title="Details">
          <KV items={[
            ['Status', <TicketStatusBadge key="s" value={t.status} />],
            ['Category', TICKET_CATEGORIES[t.category]],
            ['Reference', <span key="r" className="mono">{t.reference}</span>],
            ['Booking', booking ? <Link key="b" to={`/account/bookings/${booking.id}`} style={{ textDecoration: 'underline' }}>{booking.reference}</Link> : '—'],
            ['Opened', formatDateTime(t.createdAt)],
            ['Last update', formatDateTime(t.updatedAt)],
          ]} />
        </Panel>
      </div>
    </div>
  );
}
