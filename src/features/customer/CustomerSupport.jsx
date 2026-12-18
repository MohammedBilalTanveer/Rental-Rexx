import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LifeBuoy, Plus } from 'lucide-react';
import {
  PageHeader, Panel, Button, DataTable, TicketStatusBadge, EmptyState, Modal, Field, Select, Input, Textarea, Notice, useToast,
} from '../../components/ui';
import { useAction, useTitle } from '../../hooks/useData';
import { createTicket } from '../../services/support';
import { actorOf } from '../../services/core';
import { TICKET_CATEGORIES } from '../../data/constants';
import { formatDate, formatDateShort, formatRelative } from '../../utils/time';
import { useCustomerData } from './shared';

export default function CustomerSupport() {
  useTitle('Support requests');
  const { db, user, bookings } = useCustomerData();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const prefillBooking = params.get('booking') || '';
  const ownPrefill = bookings.find((b) => b.id === prefillBooking);
  const [open, setOpen] = useState(!!ownPrefill || params.get('new') === '1');
  const blank = () => ({
    category: ownPrefill ? 'booking_change' : '',
    bookingId: ownPrefill ? ownPrefill.id : '',
    subject: ownPrefill ? `Help with booking ${ownPrefill.reference}` : '',
    description: '',
  });
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (ownPrefill) { setForm(blank()); setOpen(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillBooking]);

  const tickets = useMemo(
    () => (user ? db.tickets.filter((t) => t.customerId === user.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) : []),
    [db, user]
  );

  const [run, { loading, error, fieldErrors, reset }] = useAction(
    () => createTicket({ customerId: user.id, bookingId: form.bookingId || null, category: form.category, subject: form.subject, description: form.description }, actorOf(user)),
    { toast, success: (t) => `Support request ${t.reference} sent.`, onDone: (t) => { setOpen(false); navigate(`/account/support/${t.id}`); } }
  );

  const close = () => {
    setOpen(false);
    reset();
    if (params.get('booking') || params.get('new')) setParams({}, { replace: true });
  };
  const startNew = () => { reset(); setForm(blank()); setOpen(true); };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const columns = [
    { key: 'subject', label: 'Request', render: (t) => (
      <div>
        <div className="cell-main">{t.subject}</div>
        <div className="cell-sub"><span className="mono">{t.reference}</span> · {TICKET_CATEGORIES[t.category]}</div>
      </div>
    ) },
    { key: 'booking', label: 'Booking', render: (t) => {
      const b = db.bookings.find((x) => x.id === t.bookingId);
      return b ? <span className="small"><span className="mono">{b.reference}</span><span className="muted"> · {formatDateShort(b.pickupAt)}</span></span> : <span className="muted">—</span>;
    } },
    { key: 'updated', label: 'Last update', render: (t) => <span className="small" title={formatDate(t.updatedAt)}>{formatRelative(t.updatedAt)}</span> },
    { key: 'status', label: 'Status', render: (t) => <TicketStatusBadge value={t.status} /> },
  ];

  return (
    <div className="stack">
      <PageHeader
        title="Support requests"
        subtitle="Ask about a booking, report lost property or share a concern. Our support team replies here."
        actions={<Button variant="primary" icon={Plus} onClick={startNew}>New support request</Button>}
      />
      <Panel flush>
        <DataTable
          columns={columns}
          rows={tickets}
          rowLink={(t) => `/account/support/${t.id}`}
          caption="Your support requests"
          empty={
            <EmptyState icon={LifeBuoy} title="No support requests yet" action={<Button variant="primary" onClick={startNew}>New support request</Button>}>
              If something isn’t right with a booking, let us know and the Rentel Rexx support team will follow up.
            </EmptyState>
          }
        />
      </Panel>
      <p className="xs muted">Demo: requests are stored in this browser and seen by sample support staff accounts only.</p>

      <Modal
        open={open}
        onClose={close}
        wide
        title="New support request"
        description="Tell us what happened and we’ll follow up using your preferred contact method."
        footer={
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button variant="primary" loading={loading} onClick={() => run()}>Send request</Button>
          </>
        }
      >
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); run(); }} noValidate>
          <Field label="Category" required error={fieldErrors.category}>
            <Select value={form.category} onChange={set('category')} placeholder="Choose a category" options={TICKET_CATEGORIES} />
          </Field>
          <Field label="Related booking" optional>
            <Select
              value={form.bookingId}
              onChange={set('bookingId')}
              placeholder="Not about a specific booking"
              options={bookings.map((b) => ({ value: b.id, label: `${b.reference} · ${formatDateShort(b.pickupAt)} · ${b.pickup.address.split(',')[0]}` }))}
            />
          </Field>
          <Field label="Subject" required error={fieldErrors.subject} className="full">
            <Input value={form.subject} onChange={set('subject')} maxLength={120} />
          </Field>
          <Field label="Description" required error={fieldErrors.description} className="full" hint="Include any details that will help — times, locations, item descriptions.">
            <Textarea rows={5} value={form.description} onChange={set('description')} maxLength={2000} />
          </Field>
          {error && !Object.keys(fieldErrors).length && <div className="full"><Notice tone="danger">{error}</Notice></div>}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      </Modal>
    </div>
  );
}
