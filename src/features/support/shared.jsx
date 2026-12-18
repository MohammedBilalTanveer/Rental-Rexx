// Shared helpers for the support area (also reused by dispatch pages).
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Satellite, UserCheck } from 'lucide-react';
import { useDB, useAction, useCurrentUser } from '../../hooks/useData';
import { Button, Field, Select, Input, Textarea, Modal, Notice, useToast } from '../../components/ui';
import { usePortalBase } from '../../components/ops';
import { createTicket } from '../../services/support';
import { actorOf } from '../../services/core';
import { TICKET_CATEGORIES, TICKET_PRIORITY_META } from '../../data/constants';
import { formatDateTime, formatTime, toDateInput } from '../../utils/time';

export const DAY_MS = 86400000;
export const PRIORITY_ORDER = { urgent: 0, high: 1, normal: 2, low: 3 };

export const REVIEW_OUTCOMES = {
  pending: 'Pending review',
  no_action: 'No action needed',
  coaching: 'Driver coaching',
  customer_contacted: 'Customer contacted',
  resolved: 'Resolved',
};

export const COMM_CHANNELS = ['Phone', 'Email', 'SMS', 'In person'];

/** Melbourne date input `days` from `now`. */
export const dateIn = (days, now = Date.now()) => toDateInput(now + days * DAY_MS);

/** Lookup maps keyed by id. */
export function useLookups(db) {
  return useMemo(() => {
    const map = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
    return { emp: map(db.employees), cus: map(db.customers), veh: map(db.vehicles), bk: map(db.bookings) };
  }, [db]);
}

/** Active support staff and admins who can own tickets. */
export const ticketAssignees = (db) =>
  db.employees.filter((e) => ['support', 'admin', 'superadmin'].includes(e.role) && e.status === 'active');

export function ticketCustomer(db, t) {
  const c = db.customers.find((x) => x.id === t.customerId);
  if (c) return { name: c.name, email: c.email, phone: c.phone ? `${c.countryCode || ''} ${c.phone}`.trim() : '', record: c };
  const b = db.bookings.find((x) => x.id === t.bookingId);
  if (b) return { name: b.customer.name, email: b.customer.email, phone: `${b.customer.countryCode || ''} ${b.customer.phone || ''}`.trim(), record: null };
  return { name: 'Guest / unknown', email: '', phone: '', record: null };
}

/** Recorded arrival time with a clear source label (driver-entered vs GPS sample). */
export function ArrivalCell({ booking: b }) {
  if (b.arrivedAt) {
    return (
      <span className="rr-arrival">
        <span className="nowrap">{formatTime(b.arrivedAt)}</span>
        <span className="rr-src driver"><UserCheck aria-hidden="true" /> driver-entered</span>
      </span>
    );
  }
  if (b.gpsArrivalAt) {
    return (
      <span className="rr-arrival">
        <span className="nowrap">{formatTime(b.gpsArrivalAt)}</span>
        <span className="rr-src gps"><Satellite aria-hidden="true" /> GPS sample</span>
      </span>
    );
  }
  return <span className="muted small">Not recorded</span>;
}

export const sourceLabel = (src) => (src === 'driver' ? 'Driver-entered' : src === 'gps' ? 'GPS sample (not live tracking)' : '—');

/** Create a support ticket from staff side. Optionally preset customer/booking. */
export function NewTicketModal({ open, onClose, presetCustomerId = '', presetBookingId = '' }) {
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const navigate = useNavigate();
  const base = usePortalBase();
  const presetBooking = db.bookings.find((b) => b.id === presetBookingId);
  const [form, setForm] = useState({
    customerId: presetCustomerId || presetBooking?.customerId || '',
    bookingId: presetBookingId || '',
    category: presetBookingId ? 'general' : '',
    priority: 'normal',
    subject: presetBooking ? `Regarding booking ${presetBooking.reference}` : '',
    description: '',
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value, ...(k === 'customerId' ? { bookingId: '' } : {}) }));
  const customerBookings = useMemo(
    () => db.bookings.filter((b) => form.customerId && b.customerId === form.customerId).sort((a, b) => b.pickupAt.localeCompare(a.pickupAt)),
    [db, form.customerId]
  );
  const [run, { loading, error, fieldErrors }] = useAction(
    () => {
      if (!form.customerId && !presetBooking) {
        const err = new Error('Choose the customer this ticket is about.');
        err.fieldErrors = { customerId: 'Choose a customer.' };
        throw err;
      }
      return createTicket({ ...form, customerId: form.customerId || null, source: 'staff' }, actorOf(user));
    },
    {
      success: (t) => `Ticket ${t.reference} created`,
      toast,
      onDone: (t) => { onClose(); navigate(`${base}/tickets/${t.id}`); },
    }
  );
  const guestBooking = presetBooking && !presetBooking.customerId;
  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="New support ticket"
      description="Log an issue on behalf of a customer. Stored in this browser only (demo)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={loading} onClick={() => run()}>Create ticket</Button>
        </>
      }
    >
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); run(); }}>
        {guestBooking ? (
          <div className="full">
            <Notice tone="info">This booking was made as a guest ({presetBooking.customer.name}). The ticket will be linked to the booking only.</Notice>
          </div>
        ) : (
          <Field label="Customer" required error={fieldErrors.customerId}>
            <Select value={form.customerId} onChange={set('customerId')} placeholder="Choose a customer" disabled={!!presetCustomerId}
              options={db.customers.map((c) => ({ value: c.id, label: `${c.name} · ${c.email}` }))} />
          </Field>
        )}
        {!guestBooking && (
          <Field label="Related booking" optional hint={form.customerId && !customerBookings.length ? 'This customer has no bookings.' : undefined}>
            <Select value={form.bookingId} onChange={set('bookingId')} placeholder={form.customerId ? 'No booking' : 'Choose a customer first'} disabled={!form.customerId || !!presetBookingId}
              options={customerBookings.map((b) => ({ value: b.id, label: `${b.reference} · ${formatDateTime(b.pickupAt)}` }))} />
          </Field>
        )}
        <Field label="Category" required error={fieldErrors.category}>
          <Select value={form.category} onChange={set('category')} placeholder="Choose a category" options={TICKET_CATEGORIES} />
        </Field>
        <Field label="Priority" required>
          <Select value={form.priority} onChange={set('priority')} options={TICKET_PRIORITY_META} />
        </Field>
        <Field label="Subject" required error={fieldErrors.subject} className="full">
          <Input value={form.subject} onChange={set('subject')} maxLength={120} />
        </Field>
        <Field label="Description" required error={fieldErrors.description} className="full">
          <Textarea rows={4} value={form.description} onChange={set('description')} placeholder="What happened, and what the customer is asking for" />
        </Field>
        {error && !Object.keys(fieldErrors).length && <div className="full"><Notice tone="danger">{error}</Notice></div>}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
}
