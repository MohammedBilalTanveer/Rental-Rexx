// Add / edit employee dialog (admin). Mount conditionally so the form re-initialises.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, Button, Field, Input, Select, Textarea, Notice, useToast } from '../../../components/ui';
import { useAction, useCurrentUser, useDB } from '../../../hooks/useData';
import { saveEmployee } from '../../../services/people';
import { actorOf } from '../../../services/core';
import { vehicleName } from '../../../services/fleet';
import { COUNTRY_CODES, EMPLOYEE_ROLES, ROLE_LABELS } from '../../../data/constants';
import { toDateInput, fromInputs } from '../../../utils/time';

const blank = { role: 'driver', name: '', email: '', countryCode: '+61', phone: '', responsibilities: '', vehicleId: '', licenceExpiry: '', password: '' };

export default function EmployeeFormModal({ employee, onClose, onSaved }) {
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const editing = !!employee;
  const isSuper = user?.role === 'superadmin';
  const [f, setF] = useState(() =>
    employee
      ? { ...blank, ...employee, licenceExpiry: employee.licenceExpiry ? toDateInput(employee.licenceExpiry) : '', vehicleId: employee.vehicleId || '', password: '' }
      : blank
  );
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const isDriver = f.role === 'driver';

  const [run, { loading, error, fieldErrors }] = useAction(
    () => {
      const { password, licenceExpiry, ...rest } = f;
      const data = { ...rest, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), responsibilities: f.responsibilities.trim() };
      if (isDriver) {
        data.licenceExpiry = licenceExpiry ? fromInputs(licenceExpiry, '12:00') : '';
        if (!editing || employee.role !== 'driver') data.availability = employee?.availability || 'off_duty';
      } else {
        data.vehicleId = '';
      }
      if (password) data.password = password;
      if (editing) data.id = employee.id;
      return saveEmployee(data, actorOf(user));
    },
    { success: editing ? 'Employee updated' : 'Employee account created', toast, onDone: (e) => onSaved?.(e) }
  );

  const roleOptions = EMPLOYEE_ROLES.map((r) => ({
    value: r,
    label: `${ROLE_LABELS[r]}${(r === 'admin' || r === 'superadmin') && !isSuper ? ' — Super Admin only' : ''}`,
    disabled: (r === 'admin' || r === 'superadmin') && !isSuper,
  }));
  const selfEdit = editing && employee.id === user?.id;

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={editing ? `Edit ${employee.name}` : 'Add employee'}
      description={editing ? `${employee.employeeNo} · ${ROLE_LABELS[employee.role]}` : 'Staff accounts are created by administrators only — there is no public employee sign-up.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="ac-employee-form" loading={loading}>{editing ? 'Save changes' : 'Create account'}</Button>
        </>
      }
    >
      <form id="ac-employee-form" className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); run(); }}>
        <Field
          label="Role"
          required
          className="full"
          error={fieldErrors.role}
          hint={isSuper ? 'Admin and Super Admin accounts can also be managed under Admin accounts.' : 'Admin and Super Admin accounts can only be created by a Super Admin.'}
        >
          <Select value={f.role} onChange={set('role')} options={roleOptions} disabled={selfEdit} />
        </Field>
        <Field label="Full name" required error={fieldErrors.name}>
          <Input value={f.name} onChange={set('name')} autoComplete="off" autoFocus />
        </Field>
        <Field label="Work email" required error={fieldErrors.email}>
          <Input type="email" value={f.email} onChange={set('email')} autoComplete="off" />
        </Field>
        <Field label="Country code">
          <Select value={f.countryCode} onChange={set('countryCode')} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.label }))} />
        </Field>
        <Field label="Phone" optional error={fieldErrors.phone}>
          <Input type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="410 000 000" />
        </Field>
        {isDriver && (
          <>
            <Field label="Default vehicle" optional>
              <Select
                value={f.vehicleId}
                onChange={set('vehicleId')}
                placeholder="No default vehicle"
                options={db.vehicles.map((v) => ({ value: v.id, label: `${v.registration} · ${vehicleName(v)}` }))}
              />
            </Field>
            <Field label="Driver licence expiry" optional hint="Used for expiry reminders (sample).">
              <Input type="date" value={f.licenceExpiry} onChange={set('licenceExpiry')} />
            </Field>
          </>
        )}
        <Field label="Responsibilities" optional className="full">
          <Textarea rows={2} value={f.responsibilities} onChange={set('responsibilities')} placeholder="e.g. Airport transfers and CBD corporate runs" />
        </Field>
        <Field
          label={editing ? 'Set a new temporary password' : 'Temporary password'}
          required={!editing}
          optional={editing}
          className="full"
          error={fieldErrors.password}
          hint={editing ? 'Leave blank to keep the current password.' : 'At least 8 characters. The employee should change it after first sign-in (demo only — stored in this browser).'}
        >
          <Input type="text" value={f.password} onChange={set('password')} autoComplete="new-password" />
        </Field>
      </form>
      {selfEdit && <p className="xs muted mt-4 mb-0">You cannot change the role of your own account.</p>}
      {!isSuper && (
        <p className="xs muted mt-2 mb-0">Need an admin account? Ask a Super Admin — they manage these under Admin accounts.</p>
      )}
      {isSuper && (
        <p className="xs muted mt-2 mb-0">Manage administrators under <Link to="/admin/system/admins" style={{ textDecoration: 'underline' }}>Admin accounts</Link>.</p>
      )}
      {error && !Object.keys(fieldErrors).length && <Notice tone="danger" className="mt-4">{error}</Notice>}
    </Modal>
  );
}
