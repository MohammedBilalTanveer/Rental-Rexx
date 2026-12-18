import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, ShieldCheck } from 'lucide-react';
import {
  PageHeader, Panel, Button, Field, Input, Select, Textarea, Modal, ConfirmDialog, Notice, DataTable, EmptyState, RoleBadge, AccountStatusBadge,
  Avatar, Badge, DemoNotice, useToast,
} from '../../components/ui';
import { useDB, useCurrentUser, useNow, useAction, useTitle } from '../../hooks/useData';
import { saveEmployee, setEmployeeStatus } from '../../services/people';
import { actorOf } from '../../services/core';
import { ROLE_LABELS, COUNTRY_CODES } from '../../data/constants';
import { formatDateTime, formatRelative } from '../../utils/time';
import { ActorBadge, entityLink } from './ops/activity';
import './ops/admin-ops.css';

const ADMIN_ROLES = ['admin', 'superadmin'];
const STATUS_ACTIONS = { active: 'Activate', suspended: 'Suspend', deactivated: 'Deactivate' };

export default function SystemAdmins() {
  useTitle('Admin accounts');
  const db = useDB();
  const user = useCurrentUser();
  const now = useNow(60000);
  const toast = useToast();
  const [edit, setEdit] = useState(null); // null | 'new' | employee
  const [confirm, setConfirm] = useState(null); // { emp, status }
  const [reviewActor, setReviewActor] = useState('');

  const admins = useMemo(() => db.employees.filter((e) => ADMIN_ROLES.includes(e.role))
    .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'superadmin' ? -1 : 1)), [db.employees]);
  const lastActivity = useMemo(() => {
    const m = {};
    db.activity.forEach((a) => { if (a.actor?.id && (!m[a.actor.id] || a.at > m[a.actor.id].at)) m[a.actor.id] = a; });
    return m;
  }, [db.activity]);
  const adminActivity = useMemo(() => db.activity
    .filter((a) => ADMIN_ROLES.includes(a.actor?.role) && (!reviewActor || a.actor.id === reviewActor))
    .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40), [db.activity, reviewActor]);

  const [runStatus, { loading: statusLoading, error: statusError, reset: resetStatus }] = useAction(
    (id, status) => setEmployeeStatus(id, status, actorOf(user)),
    { onDone: () => setConfirm(null) }
  );

  const columns = [
    { key: 'name', label: 'Admin', render: (e) => (
      <div className="row">
        <Avatar name={e.name} navy={e.role === 'superadmin'} />
        <div>
          <Link to={`/admin/employees/${e.id}`} className="cell-main ao-link">{e.name}</Link>{e.id === user?.id && <span className="cell-sub"> (you)</span>}
          <div className="cell-sub">{e.email}</div>
        </div>
      </div>
    ) },
    { key: 'role', label: 'Role', render: (e) => <RoleBadge role={e.role} /> },
    { key: 'status', label: 'Status', render: (e) => <AccountStatusBadge value={e.status} /> },
    { key: 'no', label: 'Employee no.', render: (e) => <span className="mono xs">{e.employeeNo}</span> },
    { key: 'last', label: 'Last activity', render: (e) => {
      const a = lastActivity[e.id];
      return a ? <span title={a.summary}><span className="small">{formatRelative(a.at, now)}</span><span className="cell-sub ao-block truncate" style={{ maxWidth: 220 }}>{a.summary}</span></span> : <span className="xs muted">No recorded activity</span>;
    } },
    { key: 'actions', label: 'Actions', hideLabel: true, render: (e) => {
      const self = e.id === user?.id;
      return (
        <div className="cluster" style={{ justifyContent: 'flex-end' }}>
          <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit(e)} aria-label={`Edit ${e.name}`}>Edit</Button>
          {self ? <span className="xs muted">Can’t change own status</span> : Object.entries(STATUS_ACTIONS).filter(([s]) => s !== e.status).map(([s, label]) => (
            <Button key={s} size="sm" variant={s === 'active' ? 'outline' : 'danger'} onClick={() => { resetStatus(); setConfirm({ emp: e, status: s }); }}>{label}</Button>
          ))}
        </div>
      );
    } },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Admin accounts"
        subtitle="Create and manage Admin and Super Admin accounts. Other staff accounts are managed under Employees."
        actions={<Button variant="primary" icon={Plus} onClick={() => setEdit('new')}>New admin account</Button>}
      />
      <Panel title={`Administrators (${admins.length})`} flush>
        <DataTable columns={columns} rows={admins} caption="Admin and Super Admin accounts"
          empty={<EmptyState icon={ShieldCheck} title="No admin accounts" />} />
      </Panel>

      <Panel title="Administrative activity" flush actions={
        <div className="ao-inline-filter">
          <label className="xs strong" htmlFor="adm-act">Admin</label>
          <select id="adm-act" className="select" value={reviewActor} onChange={(e) => setReviewActor(e.target.value)}>
            <option value="">All admins</option>
            {admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      }>
        {!adminActivity.length ? <EmptyState title="No administrative activity recorded" /> : (
          <ul className="list">
            {adminActivity.map((a) => {
              const l = entityLink(a, db, user);
              return (
                <li key={a.id}>
                  <div className="row-between" style={{ alignItems: 'flex-start' }}>
                    <div className="flex-1">
                      <div className="small">{a.summary}</div>
                      <div className="xs muted cluster" style={{ gap: 6 }}>{formatDateTime(a.at)} · {a.actor.name} <ActorBadge role={a.actor.role} /> <span className="mono">{a.action}</span></div>
                    </div>
                    {l && <Link to={l.to} className="xs ao-link">{l.label}</Link>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="panel-foot"><Link to="/admin/activity" className="small ao-link">Open full activity log</Link></div>
      </Panel>

      <DemoNotice>Account changes are demo records in this browser. Real account management needs server-side authentication and authorisation.</DemoNotice>

      {edit && <AdminForm employee={edit === 'new' ? null : edit} self={edit !== 'new' && edit.id === user?.id} onClose={() => setEdit(null)} toast={toast} />}
      <ConfirmDialog
        open={!!confirm}
        danger={confirm?.status !== 'active'}
        title={confirm ? `${STATUS_ACTIONS[confirm.status]} ${confirm.emp.name}?` : ''}
        confirmLabel={confirm ? STATUS_ACTIONS[confirm.status] : 'Confirm'}
        loading={statusLoading}
        onClose={() => setConfirm(null)}
        onConfirm={() => runStatus(confirm.emp.id, confirm.status).then((r) => r && toast.success(`${r.name} is now ${r.status}`))}
      >
        <div className="stack-sm">
          <p className="mb-0">
            {confirm?.status === 'active' ? 'They will be able to sign in to the admin portal again.'
              : confirm?.status === 'suspended' ? 'They will be signed out of the admin portal and unable to sign in until reactivated.'
                : 'The account will be closed. It can be reactivated later by a Super Admin.'}
          </p>
          {statusError && <Notice tone="danger">{statusError}</Notice>}
        </div>
      </ConfirmDialog>
    </div>
  );
}

function AdminForm({ employee, self, onClose, toast }) {
  const user = useCurrentUser();
  const [form, setForm] = useState(() => ({
    name: '', email: '', countryCode: '+61', phone: '', role: 'admin', responsibilities: '', password: '', ...(employee || {}), ...(employee ? { password: '' } : {}),
  }));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const [run, { loading, error, fieldErrors }] = useAction((data) => saveEmployee(data, actorOf(user)), {
    success: employee ? 'Admin account updated' : 'Admin account created', toast, onDone: onClose,
  });
  const submit = (e) => {
    e.preventDefault();
    const data = { ...form, name: form.name, email: form.email.trim(), phone: form.phone.trim() };
    if (employee && !data.password) delete data.password;
    run(data);
  };
  return (
    <Modal open onClose={onClose} title={employee ? `Edit ${employee.name}` : 'New admin account'}
      description="Admin accounts can only be created by a Super Admin. There is no public sign-up for staff."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="admin-form" loading={loading}>{employee ? 'Save changes' : 'Create account'}</Button></>}>
      <form id="admin-form" className="stack" onSubmit={submit} noValidate>
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="form-grid">
          <Field label="Full name" required error={fieldErrors.name} className="full"><Input value={form.name} onChange={set('name')} autoComplete="off" /></Field>
          <Field label="Email" required error={fieldErrors.email} className="full"><Input type="email" value={form.email} onChange={set('email')} autoComplete="off" /></Field>
          <Field label="Country code"><Select value={form.countryCode} onChange={set('countryCode')} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.label }))} /></Field>
          <Field label="Phone" optional error={fieldErrors.phone}><Input type="tel" value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Role" required error={fieldErrors.role} hint={self ? 'You cannot change your own role.' : 'Super Admins can manage admin accounts, roles and system settings.'}>
            <Select value={form.role} onChange={set('role')} disabled={self} options={{ admin: ROLE_LABELS.admin, superadmin: ROLE_LABELS.superadmin }} />
          </Field>
          <Field label={employee ? 'New password' : 'Temporary password'} required={!employee} optional={!!employee} error={fieldErrors.password}
            hint={employee ? 'Leave blank to keep the current password.' : 'At least 8 characters. Share it securely; demo only.'}>
            <Input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
          </Field>
          <Field label="Responsibilities" optional className="full"><Textarea rows={2} value={form.responsibilities || ''} onChange={set('responsibilities')} /></Field>
        </div>
        {employee && <p className="xs muted mb-0">Status: <Badge tone="neutral" noDot>{employee.status}</Badge> — change status from the account list.</p>}
      </form>
    </Modal>
  );
}
