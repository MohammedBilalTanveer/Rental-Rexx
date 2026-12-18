import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, MessageSquareWarning, X } from 'lucide-react';
import { useDB, useCurrentUser, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, Tabs, SearchInput, Field, Select, Button, EmptyState, Badge, PriorityBadge, TicketStatusBadge,
} from '../../components/ui';
import { DataTable } from '../../components/ui/DataTable';
import { usePortalBase } from '../../components/ops';
import { TICKET_CATEGORIES, TICKET_PRIORITY_META, OPEN_TICKET_STATUSES } from '../../data/constants';
import { formatDateShort, formatTime } from '../../utils/time';
import { useLookups, ticketAssignees, ticketCustomer, NewTicketModal, PRIORITY_ORDER } from './shared';
import './support.css';

const norm = (s) => String(s || '').toLowerCase();

export default function SupportTickets() {
  useTitle('Support tickets');
  const db = useDB();
  const user = useCurrentUser();
  const base = usePortalBase();
  const L = useLookups(db);
  const [params, setParams] = useSearchParams();
  const customerFilter = params.get('customer') || '';
  const [tab, setTab] = useState(params.get('tab') || 'open');
  const [f, setF] = useState({ q: '', category: '', priority: '', assignee: '' });
  const [newOpen, setNewOpen] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const enriched = useMemo(() => db.tickets.map((t) => ({ ...t, _cust: ticketCustomer(db, t), _bk: L.bk[t.bookingId] })), [db, L]);

  const tabDefs = useMemo(() => {
    const isOpen = (t) => OPEN_TICKET_STATUSES.includes(t.status);
    const defs = [
      { id: 'open', label: 'Open', test: isOpen },
      { id: 'mine', label: 'Mine', test: (t) => isOpen(t) && t.assigneeId === user?.id },
      { id: 'unassigned', label: 'Unassigned', test: (t) => isOpen(t) && !t.assigneeId },
      { id: 'escalated', label: 'Escalated', test: (t) => isOpen(t) && t.escalated },
      { id: 'resolved', label: 'Resolved / closed', test: (t) => ['resolved', 'closed'].includes(t.status) },
      { id: 'all', label: 'All', test: () => true },
    ];
    const scoped = enriched.filter((t) => !customerFilter || t.customerId === customerFilter);
    return defs.map((d) => ({ ...d, count: scoped.filter(d.test).length }));
  }, [enriched, user, customerFilter]);

  const rows = useMemo(() => {
    const def = tabDefs.find((d) => d.id === tab) || tabDefs[0];
    const q = norm(f.q).trim();
    return enriched
      .filter(def.test)
      .filter((t) => !customerFilter || t.customerId === customerFilter)
      .filter((t) => !f.category || t.category === f.category)
      .filter((t) => !f.priority || t.priority === f.priority)
      .filter((t) => !f.assignee || (f.assignee === 'none' ? !t.assigneeId : t.assigneeId === f.assignee))
      .filter((t) => !q || [t.reference, t.subject, t._cust.name, t._cust.email, t._bk?.reference].map(norm).join(' ').includes(q))
      .sort((a, b) => {
        const closed = (t) => (['resolved', 'closed'].includes(t.status) ? 1 : 0);
        return closed(a) - closed(b) || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.createdAt.localeCompare(a.createdAt);
      });
  }, [enriched, tabDefs, tab, f, customerFilter]);

  const customerName = customerFilter ? (L.cus[customerFilter]?.name || 'Unknown customer') : '';
  const clearCustomer = () => { const p = new URLSearchParams(params); p.delete('customer'); setParams(p, { replace: true }); };

  const columns = [
    { key: 'ref', label: 'Reference', render: (t) => <span className="cell-main mono">{t.reference}</span> },
    {
      key: 'subject', label: 'Subject', render: (t) => (
        <div style={{ minWidth: 0 }}>
          <div className="cell-main">{t.subject}</div>
          <div className="cell-sub">{t._cust.name}</div>
        </div>
      ),
    },
    { key: 'booking', label: 'Booking', render: (t) => (t._bk ? <Link className="mono small" to={`${base}/bookings/${t._bk.id}`}>{t._bk.reference}</Link> : <span className="muted">—</span>) },
    { key: 'cat', label: 'Category', render: (t) => <span className="small">{TICKET_CATEGORIES[t.category] || t.category}</span> },
    { key: 'pri', label: 'Priority', render: (t) => <PriorityBadge value={t.priority} /> },
    { key: 'assignee', label: 'Assignee', render: (t) => (t.assigneeId ? L.emp[t.assigneeId]?.name || '—' : <span className="muted">Unassigned</span>) },
    { key: 'created', label: 'Created', render: (t) => <span className="nowrap small">{formatDateShort(t.createdAt)} · {formatTime(t.createdAt)}</span> },
    {
      key: 'status', label: 'Status', render: (t) => (
        <span className="cluster" style={{ justifyContent: 'flex-end' }}>
          <TicketStatusBadge value={t.status} />
          {t.escalated && <Badge tone="danger" title="Escalated to administrators"><MessageSquareWarning size={12} aria-hidden="true" /> Escalated</Badge>}
        </span>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Support tickets"
        subtitle="Customer complaints, enquiries and follow-ups. Internal notes are never shown to customers."
        actions={<Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>New ticket</Button>}
      />
      <Panel flush>
        <div className="rr-tabs-wrap">
          <Tabs label="Ticket views" tabs={tabDefs.map(({ id, label, count }) => ({ id, label, count }))} value={tab} onChange={setTab} />
        </div>
        <form className="toolbar" role="search" aria-label="Filter tickets" onSubmit={(e) => e.preventDefault()}>
          <SearchInput label="Search" placeholder="Reference, subject, customer or booking" value={f.q} onChange={set('q')} />
          <Field label="Category"><Select value={f.category} onChange={set('category')} placeholder="All categories" options={TICKET_CATEGORIES} /></Field>
          <Field label="Priority"><Select value={f.priority} onChange={set('priority')} placeholder="Any priority" options={TICKET_PRIORITY_META} /></Field>
          <Field label="Assignee">
            <Select value={f.assignee} onChange={set('assignee')} placeholder="Anyone"
              options={[{ value: 'none', label: 'Unassigned' }, ...ticketAssignees(db).map((e) => ({ value: e.id, label: e.id === user?.id ? `${e.name} (me)` : e.name }))]} />
          </Field>
        </form>
        {customerFilter && (
          <div className="rr-hint">
            <span className="rr-chip">Customer: {customerName}<button type="button" onClick={clearCustomer} aria-label={`Remove customer filter ${customerName}`}><X size={12} aria-hidden="true" /></button></span>
          </div>
        )}
        <DataTable
          caption="Support tickets"
          columns={columns}
          rows={rows}
          rowLink={(t) => `${base}/tickets/${t.id}`}
          empty={<EmptyState title={tab === 'mine' ? 'No tickets assigned to you' : 'No tickets match'}>Adjust the filters or choose another view.</EmptyState>}
        />
      </Panel>
      {newOpen && <NewTicketModal open presetCustomerId={customerFilter} onClose={() => setNewOpen(false)} />}
    </div>
  );
}
