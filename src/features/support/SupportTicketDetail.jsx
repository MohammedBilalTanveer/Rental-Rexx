import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Lock, MessageSquare, ArrowRightLeft, UserPlus, Flag, CircleDot, CheckCircle2, Archive, MessageSquareWarning, SearchX, Mail, Phone, PlusCircle,
} from 'lucide-react';
import { useDB, useNow, useCurrentUser, useAction, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, Button, Badge, Field, Select, Textarea, Modal, Notice, EmptyState, KV, useToast,
  TicketStatusBadge, PriorityBadge, BookingStatusBadge, PunctualityBadge,
} from '../../components/ui';
import { usePortalBase, RouteLine } from '../../components/ops';
import { assignTicket, setTicketStatus, setTicketPriority, addTicketEntry, escalateTicket } from '../../services/support';
import { punctuality } from '../../services/bookings';
import { actorOf } from '../../services/core';
import { vehicleName } from '../../services/fleet';
import { TICKET_STATUS_META, TICKET_PRIORITY_META, TICKET_CATEGORIES } from '../../data/constants';
import { formatDateTime, formatRelative } from '../../utils/time';
import { useLookups, ticketAssignees, ticketCustomer, COMM_CHANNELS } from './shared';
import './support.css';

const EVENT_ICONS = { created: PlusCircle, status: CircleDot, assignment: ArrowRightLeft, escalation: MessageSquareWarning };

function ActivityEntry({ e, now }) {
  const isPriority = e.type === 'note' && /^Priority set to/.test(e.text);
  if (e.type === 'note' && !isPriority) {
    return (
      <li className="rr-entry internal">
        <div className="rr-entry-head"><Lock size={12} aria-hidden="true" /><Badge tone="gold" noDot>Internal</Badge><strong>{e.by?.name}</strong><span>· {formatDateTime(e.at)}</span></div>
        <div className="rr-entry-body">{e.text}</div>
      </li>
    );
  }
  if (e.type === 'communication') {
    const fromCustomer = e.by?.role === 'customer';
    const m = /^\[([^\]]+)\]\s*/.exec(e.text);
    return (
      <li className={`rr-entry comm${fromCustomer ? ' from-customer' : ''}`}>
        <div className="rr-entry-head">
          <MessageSquare size={12} aria-hidden="true" />
          <Badge tone={fromCustomer ? 'violet' : 'info'} noDot>{fromCustomer ? 'Customer message' : `Customer communication${m ? ` · ${m[1]}` : ''}`}</Badge>
          <strong>{e.by?.name}</strong><span>· {formatDateTime(e.at)}</span>
        </div>
        <div className="rr-entry-body">{m ? e.text.slice(m[0].length) : e.text}</div>
      </li>
    );
  }
  const Icon = isPriority ? Flag : EVENT_ICONS[e.type] || CircleDot;
  return (
    <li className={`rr-entry event ${e.type}`}>
      <Icon aria-hidden="true" />
      <span><strong className="small" style={{ color: 'inherit' }}>{e.text}</strong> · {e.by?.name} · <time dateTime={e.at} title={formatDateTime(e.at)}>{formatRelative(e.at, now)}</time>{e.internal && e.type !== 'created' ? ' · internal' : ''}</span>
    </li>
  );
}

export default function SupportTicketDetail() {
  const { id } = useParams();
  const db = useDB();
  const now = useNow();
  const user = useCurrentUser();
  const toast = useToast();
  const base = usePortalBase();
  const L = useLookups(db);
  const t = db.tickets.find((x) => x.id === id || x.reference === id);
  useTitle(t ? `${t.reference} · ${t.subject}` : 'Ticket not found');

  const [mode, setMode] = useState('note');
  const [text, setText] = useState('');
  const [channel, setChannel] = useState('Phone');
  const [escOpen, setEscOpen] = useState(false);
  const [reason, setReason] = useState('');
  const actor = actorOf(user);

  const [send, sendState] = useAction(() => addTicketEntry(t.id, { type: mode, text, channel: mode === 'communication' ? channel : undefined }, actor), {
    success: mode === 'note' ? 'Internal note added' : 'Customer communication recorded', toast, onDone: () => setText(''),
  });
  const [changeStatus, statusState] = useAction((s) => setTicketStatus(t.id, s, actor), { success: (r) => `Status set to ${TICKET_STATUS_META[r.status].label}`, toast });
  const [changePriority, priorityState] = useAction((p) => setTicketPriority(t.id, p, actor), { success: 'Priority updated', toast });
  const [assign, assignState] = useAction((aid) => assignTicket(t.id, aid, actor), { success: (r) => (r.assigneeId ? `Assigned to ${L.emp[r.assigneeId]?.name || 'staff'}` : 'Ticket unassigned'), toast });
  const [escalate, escState] = useAction(() => escalateTicket(t.id, reason, actor), {
    success: 'Escalated to administrators', toast, onDone: () => { setEscOpen(false); setReason(''); },
  });

  if (!t) {
    return (
      <div className="stack-lg">
        <PageHeader title="Ticket not found" breadcrumb={[{ label: 'Tickets', to: `${base}/tickets` }, { label: 'Not found' }]} />
        <EmptyState icon={SearchX} title="We couldn't find that ticket" action={<Button to={`${base}/tickets`}>Back to tickets</Button>}>It may have been removed when the demo data was reset.</EmptyState>
      </div>
    );
  }

  const cust = ticketCustomer(db, t);
  const b = L.bk[t.bookingId];
  const bp = b ? punctuality(b, db.settings.gracePeriodMinutes, now) : null;
  const otherTickets = t.customerId ? db.tickets.filter((x) => x.customerId === t.customerId && x.id !== t.id).length : 0;
  const assignees = ticketAssignees(db);
  const closed = ['resolved', 'closed'].includes(t.status);
  const busy = statusState.loading || priorityState.loading || assignState.loading;
  const canAssignSelf = user && assignees.some((e) => e.id === user.id) && t.assigneeId !== user.id;
  const activity = [...t.activity].sort((a, z) => a.at.localeCompare(z.at));

  return (
    <div className="stack-lg">
      <PageHeader
        breadcrumb={[{ label: 'Tickets', to: `${base}/tickets` }, { label: t.reference }]}
        title={t.subject}
        subtitle={`${t.reference} · ${TICKET_CATEGORIES[t.category] || t.category} · opened ${formatDateTime(t.createdAt)} · ${t.source === 'staff' ? 'logged by staff' : 'from customer portal'}`}
        actions={
          <>
            <TicketStatusBadge value={t.status} />
            <PriorityBadge value={t.priority} />
            {t.escalated && <Badge tone="danger"><MessageSquareWarning size={12} aria-hidden="true" /> Escalated</Badge>}
          </>
        }
      />

      <div className="split">
        <div className="stack">
          <Panel title="Description">
            <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{t.description}</p>
          </Panel>

          <Panel title="Activity" actions={<span className="xs muted">{activity.length} entries</span>}>
            <ol className="rr-activity" aria-label="Ticket activity, oldest first">
              {activity.map((e) => <ActivityEntry key={e.id} e={e} now={now} />)}
            </ol>

            <form className={`rr-composer stack-sm mt-4 mode-${mode}`} onSubmit={(e) => { e.preventDefault(); send(); }}>
              <div className="segmented" role="radiogroup" aria-label="Entry type">
                <label><input type="radio" name="entry-mode" value="note" checked={mode === 'note'} onChange={() => setMode('note')} /> <Lock size={13} aria-hidden="true" /> Internal note</label>
                <label><input type="radio" name="entry-mode" value="communication" checked={mode === 'communication'} onChange={() => setMode('communication')} /> <MessageSquare size={13} aria-hidden="true" /> Record customer communication</label>
              </div>
              {mode === 'communication' && (
                <Field label="Channel">
                  <Select value={channel} onChange={(e) => setChannel(e.target.value)} options={COMM_CHANNELS.map((c) => ({ value: c, label: c }))} />
                </Field>
              )}
              <Field
                label={mode === 'note' ? 'Internal note (staff only)' : 'Summary of the communication'}
                hint={mode === 'note' ? 'Visible to Rentel Rexx staff only.' : 'Recorded on the ticket history. Nothing is sent from this demo.'}
                error={sendState.error}
              >
                <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={mode === 'note' ? 'Context, next steps or findings for the team' : 'e.g. Called the customer, apologised and offered a follow-up'} />
              </Field>
              <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
                <Button type="submit" variant={mode === 'note' ? 'gold' : 'primary'} loading={sendState.loading} disabled={!text.trim()}>
                  {mode === 'note' ? 'Add internal note' : 'Record communication'}
                </Button>
              </div>
            </form>
          </Panel>
        </div>

        <aside className="rr-side" aria-label="Ticket management">
          <Panel title="Manage ticket">
            <Field label="Status">
              <Select value={t.status} disabled={busy} onChange={(e) => changeStatus(e.target.value)} options={TICKET_STATUS_META} />
            </Field>
            <Field label="Priority">
              <Select value={t.priority} disabled={busy} onChange={(e) => changePriority(e.target.value)} options={TICKET_PRIORITY_META} />
            </Field>
            <Field label="Assignee">
              <Select value={t.assigneeId || ''} disabled={busy} onChange={(e) => assign(e.target.value || null)} placeholder="Unassigned"
                options={assignees.map((e) => ({ value: e.id, label: `${e.name}${e.id === user?.id ? ' (me)' : ''} · ${e.role === 'support' ? 'Support' : 'Admin'}` }))} />
            </Field>
            <div className="cluster">
              {canAssignSelf && <Button size="sm" variant="outline" icon={UserPlus} onClick={() => assign(user.id)} disabled={busy}>Assign to me</Button>}
              {!t.escalated && <Button size="sm" variant="danger" icon={MessageSquareWarning} onClick={() => setEscOpen(true)}>Escalate to admin</Button>}
            </div>
            <div className="cluster">
              {t.status !== 'resolved' && t.status !== 'closed' && <Button size="sm" variant="primary" icon={CheckCircle2} onClick={() => changeStatus('resolved')} disabled={busy}>Resolve</Button>}
              {t.status !== 'closed' && <Button size="sm" variant="outline" icon={Archive} onClick={() => changeStatus('closed')} disabled={busy}>Close</Button>}
              {closed && <Button size="sm" variant="ghost" onClick={() => changeStatus('in_progress')} disabled={busy}>Reopen</Button>}
            </div>
            {t.escalated && <Notice tone="danger">Escalated to administrators. They are notified and can view this ticket in the admin portal.</Notice>}
          </Panel>

          <Panel title="Customer">
            <KV items={[
              ['Name', cust.name],
              ['Email', cust.email ? <a key="e" href={`mailto:${cust.email}`} className="row" style={{ gap: 4 }}><Mail size={14} aria-hidden="true" />{cust.email}</a> : null],
              ['Phone', cust.phone ? <a key="p" href={`tel:${cust.phone.replace(/\s/g, '')}`} className="row" style={{ gap: 4 }}><Phone size={14} aria-hidden="true" />{cust.phone}</a> : null],
            ]} />
            {t.customerId && (
              <Link to={`${base}/tickets?customer=${t.customerId}&tab=all`} className="small" style={{ textDecoration: 'underline' }}>
                {otherTickets ? `View ${otherTickets} other ticket${otherTickets > 1 ? 's' : ''} from this customer` : 'No other tickets from this customer'}
              </Link>
            )}
          </Panel>

          <Panel title="Linked booking">
            {b ? (
              <>
                <div className="row-between">
                  <Link to={`${base}/bookings/${b.id}`} className="mono strong">{b.reference}</Link>
                  <BookingStatusBadge value={b.status} />
                </div>
                <RouteLine booking={b} compact />
                <KV items={[
                  ['Pickup', formatDateTime(b.pickupAt)],
                  ['Driver', L.emp[b.driverId]?.name || 'Unassigned'],
                  ['Vehicle', L.veh[b.vehicleId] ? `${L.veh[b.vehicleId].registration} · ${vehicleName(L.veh[b.vehicleId])}` : '—'],
                  ['Punctuality', <PunctualityBadge key="p" value={bp.key} minutes={bp.minutes} overdue={bp.overdue} />],
                ]} />
                <div><Button size="sm" variant="outline" to={`${base}/bookings/${b.id}`}>Open booking</Button></div>
              </>
            ) : (
              <p className="muted small mb-0">No booking linked to this ticket.</p>
            )}
          </Panel>
        </aside>
      </div>

      <Modal
        open={escOpen}
        onClose={() => setEscOpen(false)}
        title="Escalate to administrators"
        description={`${t.reference} · ${t.subject}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEscOpen(false)}>Cancel</Button>
            <Button variant="danger-solid" loading={escState.loading} disabled={!reason.trim()} onClick={() => escalate()}>Escalate</Button>
          </>
        }
      >
        <div className="stack">
          <p className="small mb-0">Administrators are notified. Low and normal priority tickets are raised to High.</p>
          <Field label="Reason for escalation" required error={escState.error}>
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why this needs an administrator's decision" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
