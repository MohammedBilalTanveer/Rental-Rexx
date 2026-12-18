import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Flag, Users, X } from 'lucide-react';
import { PageHeader, Panel, SearchInput, Field, Select, DataTable, AccountStatusBadge, Button, EmptyState, Avatar, Stat } from '../../components/ui';
import { useDB, useCurrentUser, useTitle } from '../../hooks/useData';
import { hasPermission } from '../../services/settings';
import { ACCOUNT_STATUS_META, OPEN_TICKET_STATUSES, CONTACT_METHODS } from '../../data/constants';
import { formatDate } from '../../utils/time';
import { phoneOf, useQueryModal } from './core/shared';
import CustomerFormModal from './core/CustomerFormModal';
import './core/admin-core.css';

export default function AdminCustomers() {
  useTitle('Customers');
  const db = useDB();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [flag, setFlag] = useState('');
  const [addOpen, setAddOpen] = useQueryModal('new');
  const canManage = hasPermission(db, user, 'customers.manage');

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return db.customers
      .filter((c) => (!status || c.status === status) && (!flag || (flag === 'flagged' ? c.flagged : !c.flagged)))
      .filter((c) => !query || [c.name, c.email, c.phone, c.company].join(' ').toLowerCase().includes(query))
      .map((c) => ({
        ...c,
        _bookings: db.bookings.filter((b) => b.customerId === c.id).length,
        _tickets: db.tickets.filter((t) => t.customerId === c.id && OPEN_TICKET_STATUSES.includes(t.status)).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [db, q, status, flag]);

  const totals = useMemo(() => ({
    all: db.customers.length,
    active: db.customers.filter((c) => c.status === 'active').length,
    flagged: db.customers.filter((c) => c.flagged).length,
    newThisMonth: db.customers.filter((c) => Date.now() - new Date(c.createdAt).getTime() < 30 * 86400000).length,
  }), [db.customers]);

  const anyFilter = q || status || flag;
  const clear = () => { setQ(''); setStatus(''); setFlag(''); };

  const columns = [
    {
      key: 'name', label: 'Customer', render: (c) => (
        <div className="row" style={{ alignItems: 'center' }}>
          <Avatar name={c.name} />
          <div style={{ minWidth: 0 }}>
            <div className="cell-main">{c.name}</div>
            <div className="cell-sub" style={{ overflowWrap: 'anywhere' }}>{c.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'phone', label: 'Phone', render: (c) => (
        <div>
          <div className="small nowrap">{phoneOf(c) || '—'}</div>
          <div className="cell-sub">Prefers {CONTACT_METHODS[c.contactMethod]?.toLowerCase() || '—'}</div>
        </div>
      ),
    },
    { key: '_bookings', label: 'Bookings', render: (c) => <span className="strong">{c._bookings}</span> },
    { key: '_tickets', label: 'Open tickets', render: (c) => (c._tickets ? <span className="strong">{c._tickets}</span> : <span className="muted">0</span>) },
    { key: 'since', label: 'Member since', render: (c) => <span className="small nowrap">{formatDate(c.createdAt)}</span> },
    { key: 'status', label: 'Status', render: (c) => <AccountStatusBadge value={c.status} /> },
    {
      key: 'flag', label: 'Flag', render: (c) => (c.flagged ? <span className="ac-flag" title="Flagged for staff attention"><Flag aria-hidden="true" />Flagged</span> : <span className="sr-only">Not flagged</span>),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Customer accounts, contact preferences and booking history."
        actions={canManage && <Button variant="primary" icon={UserPlus} onClick={() => setAddOpen(true)}>Add customer</Button>}
      />
      <div className="ac-stats mb-6">
        <Stat label="Customers" value={totals.all} icon={Users} />
        <Stat label="Active" value={totals.active} />
        <Stat label="Flagged" value={totals.flagged} icon={Flag} accent={totals.flagged > 0} />
        <Stat label="Joined in last 30 days" value={totals.newThisMonth} />
      </div>
      <Panel flush>
        <div className="toolbar" role="search" aria-label="Filter customers">
          <SearchInput label="Search" placeholder="Name, email, phone or company" value={q} onChange={(e) => setQ(e.target.value)} />
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={ACCOUNT_STATUS_META} />
          </Field>
          <Field label="Flag">
            <Select value={flag} onChange={(e) => setFlag(e.target.value)} placeholder="Flagged & not flagged" options={{ flagged: 'Flagged only', clear: 'Not flagged' }} />
          </Field>
          {anyFilter && <Button variant="ghost" size="sm" icon={X} onClick={clear}>Clear</Button>}
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          rowLink={(c) => `/admin/customers/${c.id}`}
          caption="Customers"
          empty={
            <EmptyState icon={Users} title={anyFilter ? 'No customers match' : 'No customers yet'}
              action={anyFilter ? <Button size="sm" variant="outline" onClick={clear}>Clear filters</Button> : canManage && <Button size="sm" variant="primary" icon={UserPlus} onClick={() => setAddOpen(true)}>Add customer</Button>}>
              {anyFilter ? 'Try a different search or filter.' : 'Customers appear here when they register or when staff add them.'}
            </EmptyState>
          }
        />
        <div className="ac-table-foot"><span>Showing {rows.length} of {db.customers.length} customers</span><span>Sample customer data stored in this browser.</span></div>
      </Panel>
      {addOpen && canManage && <CustomerFormModal onClose={() => setAddOpen(false)} onSaved={(c) => { setAddOpen(false); navigate(`/admin/customers/${c.id}`); }} />}
    </div>
  );
}
