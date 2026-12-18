// Add / edit customer dialog (admin). Mount conditionally so the form re-initialises.
import { useState } from 'react';
import { Modal, Button, Field, Input, Select, Textarea, Notice, useToast } from '../../../components/ui';
import { useAction, useCurrentUser } from '../../../hooks/useData';
import { saveCustomer } from '../../../services/people';
import { actorOf } from '../../../services/core';
import { COUNTRY_CODES, CONTACT_METHODS } from '../../../data/constants';

const blank = { name: '', email: '', countryCode: '+61', phone: '', contactMethod: 'email', company: '', notes: '', password: '' };

export default function CustomerFormModal({ customer, onClose, onSaved }) {
  const user = useCurrentUser();
  const toast = useToast();
  const editing = !!customer;
  const [f, setF] = useState(() => (customer ? { ...blank, ...customer, password: '' } : blank));
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [run, { loading, error, fieldErrors }] = useAction(
    () => {
      const { password, ...rest } = f;
      const data = { ...rest, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() };
      if (password) data.password = password;
      if (editing) data.id = customer.id;
      return saveCustomer(data, actorOf(user));
    },
    { success: editing ? 'Customer updated' : 'Customer account created', toast, onDone: (c) => onSaved?.(c) }
  );

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={editing ? `Edit ${customer.name}` : 'Add customer'}
      description={editing ? 'Update contact details and internal notes.' : 'Create a customer record for phone or email bookings. The customer can sign in with the temporary password (demo only).'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="ac-customer-form" loading={loading}>{editing ? 'Save changes' : 'Create customer'}</Button>
        </>
      }
    >
      <form id="ac-customer-form" className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); run(); }}>
        <Field label="Full name" required error={fieldErrors.name}>
          <Input value={f.name} onChange={set('name')} autoComplete="off" autoFocus />
        </Field>
        <Field label="Email" required error={fieldErrors.email}>
          <Input type="email" value={f.email} onChange={set('email')} autoComplete="off" />
        </Field>
        <Field label="Country code">
          <Select value={f.countryCode} onChange={set('countryCode')} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.label }))} />
        </Field>
        <Field label="Phone" optional error={fieldErrors.phone}>
          <Input type="tel" value={f.phone} onChange={set('phone')} inputMode="tel" placeholder="412 345 678" />
        </Field>
        <Field label="Preferred contact method">
          <Select value={f.contactMethod} onChange={set('contactMethod')} options={CONTACT_METHODS} />
        </Field>
        <Field label="Company" optional>
          <Input value={f.company} onChange={set('company')} />
        </Field>
        <Field label="Internal notes" optional className="full" hint="Visible to Rentel Rexx staff only.">
          <Textarea rows={3} value={f.notes} onChange={set('notes')} />
        </Field>
        <Field
          label={editing ? 'Set a new temporary password' : 'Temporary password'}
          required={!editing}
          optional={editing}
          className="full"
          error={fieldErrors.password}
          hint={editing ? 'Leave blank to keep the current password.' : 'At least 8 characters. Share it with the customer through a secure channel (demo only — stored in this browser).'}
        >
          <Input type="text" value={f.password} onChange={set('password')} autoComplete="new-password" />
        </Field>
      </form>
      {error && !Object.keys(fieldErrors).length && <Notice tone="danger" className="mt-4">{error}</Notice>}
    </Modal>
  );
}
