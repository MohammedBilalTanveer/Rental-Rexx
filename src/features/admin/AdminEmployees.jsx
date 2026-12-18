import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, UserCog, X, ShieldCheck } from 'lucide-react';
import {
  PageHeader, Panel, Tabs, SearchInput, Field, Select, DataTable, RoleBadge, AccountStatusBadge, AvailabilityBadge, Button, EmptyState, Avatar, Notice,
} from '../../components/ui';
import { useDB, useCurrentUser, useTitle } from '../../hooks/useData';
import { hasPermission } from '../../services/settings';
import { ACCOUNT_STATUS_META } from '../../data/constants';
import { formatDate } from '../../utils/time';
import { phoneOf, useQueryModal } from './core/shared';
import EmployeeFormModal from './core/EmployeeFormModal';
import './core/admin-core.css';

const ROLE_TABS = [
  { id: '', label: 'All' },
  { id: 'driver', label: 'Drivers' },
  { id: 'dispatcher', label: 'Dispatchers' },
  { id: 'support', label: 'Support' },
  { id: 'admin', label: 'Admins' },
  { id: 'superadmin', label: 'Super admins' },
];

export default function AdminEmployees() {
  useTitle('Employees');
  const db = useDB();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const role = ROLE_TABS.some((t) => t.id && t.id === params.get('role')) ? params.get('role') : '';
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [addOpen, setAddOpen] = useQueryModal('new');
  const canManage = hasPermission(db, user, 'employees.manage');
  const isSuper = user?.role === 'superadmin';

  const setRole = (r) => {
    const next = new URLSearchParams(params);
    if (r) next.set('role', r); else next.delete('role');
    setParams(next, { replace: true });
  };

  const { rows, counts } = useMemo(() => {
    const query = q.trim().toLowerCase();
    const base = db.employees
      .filter((e) => !status || e.status === status)
      .filter((e) => !query || [e.name, e.email, e.employeeNo, e.phone].join(' ').toLowerCase().includes(query));
    const c = {};
    ROLE_TABS.forEach((t) => { c[t.id] = t.id ? base.filter((e) => e.role === t.id).length : base.length; });
    return { rows: (role ? base.filter((e) => e.role === role) : base).sort((a, b) => a.name.localeCompare(b.name)), counts: c };
  }, [db.employees, q, status, role]);

  const vehicleReg = (id) => db.vehicles.find((v) => v.id === id)?.registration;
  const anyFilter = q || status;
  const clear = () => { setQ(''); setStatus(''); };

  const columns = [
    {
      key: 'name', label: 'Employee', render: (e) => (
        <div className="row">
          <Avatar name={e.name} navy={e.role === 'admin' || e.role === 'superadmin'} />
          <div style={{ minWidth: 0 }}>
            <div className="cell-main">{e.name}{e.id === user?.id && <span className="muted small"> (you)</span>}</div>
            <div className="cell-sub mono">{e.employeeNo}</div>
          </div>
        </div>
      ),
    },
    { key: 'role', label: 'Role', render: (e) => <RoleBadge role={e.role} /> },
    {
      key: 'contact', label: 'Email / phone', render: (e) => (
        <div>
          <div className="small" style={{ overflowWrap: 'anywhere' }}>{e.email}</div>
          <div className="cell-sub nowrap">{phoneOf(e) || '—'}</div>
        </div>
      ),
    },
    { key: 'status', label: 'Status', render: (e) => <AccountStatusBadge value={e.status} /> },
    { key: 'availability', label: 'Availability', render: (e) => (e.role === 'driver' ? <AvailabilityBadge value={e.availability} /> : <span className="muted small">—</span>) },
    { key: 'vehicle', label: 'Vehicle', render: (e) => (e.role === 'driver' && vehicleReg(e.vehicleId) ? <span className="mono small">{vehicleReg(e.vehicleId)}</span> : <span className="muted small">—</span>) },
    { key: 'created', label: 'Created', render: (e) => <span className="small nowrap">{formatDate(e.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Employees"
        subtitle="Drivers, dispatchers, support staff and administrators."
        actions={canManage && <Button variant="primary" icon={UserPlus} onClick={() => setAddOpen(true)}>Add employee</Button>}
      />
      <Notice tone="info" className="mb-6" icon={ShieldCheck} title="No public employee sign-up.">
        Staff accounts are created here by an administrator, who shares a temporary password with the employee.{' '}
        {isSuper
          ? <>Admin and Super Admin accounts are also managed under <Link to="/admin/system/admins" style={{ textDecoration: 'underline' }}>Admin accounts</Link>.</>
          : 'Only a Super Admin can create or change Admin accounts.'}
      </Notice>
      <Panel flush>
        <div className="ac-tabs-wrap">
          <Tabs tabs={ROLE_TABS.map((t) => ({ ...t, count: counts[t.id] }))} value={role} onChange={setRole} label="Filter employees by role" />
        </div>
        <div className="toolbar" role="search" aria-label="Filter employees">
          <SearchInput label="Search" placeholder="Name, email, phone or employee no." value={q} onChange={(e) => setQ(e.target.value)} />
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={ACCOUNT_STATUS_META} />
          </Field>
          {anyFilter && <Button variant="ghost" size="sm" icon={X} onClick={clear}>Clear</Button>}
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          rowLink={(e) => `/admin/employees/${e.id}`}
          caption="Employees"
          empty={
            <EmptyState icon={UserCog} title="No employees match"
              action={anyFilter ? <Button size="sm" variant="outline" onClick={clear}>Clear filters</Button> : null}>
              {anyFilter ? 'Try a different search or status.' : 'No accounts with this role yet.'}
            </EmptyState>
          }
        />
        <div className="ac-table-foot"><span>Showing {rows.length} of {db.employees.length} employees</span><span>Sample staff data stored in this browser.</span></div>
      </Panel>
      {addOpen && canManage && (
        <EmployeeFormModal onClose={() => setAddOpen(false)} onSaved={(e) => { setAddOpen(false); navigate(`/admin/employees/${e.id}`); }} />
      )}
    </div>
  );
}
