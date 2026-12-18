import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pencil, Flag, FlagOff, UserCheck, PauseCircle, UserX, Plus, Mail, Phone, LifeBuoy, Star } from 'lucide-react';
import {
  PageHeader, Panel, Button, Badge, AccountStatusBadge, BookingStatusBadge, TicketStatusBadge, PriorityBadge, KV, Avatar, DataTable, EmptyState,
  ConfirmDialog, Notice, Stars, useToast,
} from '../../components/ui';
import { bookingTypeLabel } from '../../components/ops';
import { useDB, useCurrentUser, useAction, useTitle } from '../../hooks/useData';
import { setCustomerStatus, toggleCustomerFlag } from '../../services/people';
import { hasPermission } from '../../services/settings';
import { actorOf } from '../../services/core';
import { CONTACT_METHODS, OPEN_BOOKING_STATUSES, OPEN_TICKET_STATUSES, TICKET_CATEGORIES } from '../../data/constants';
import { formatDate, formatDateTime, formatDateShort } from '../../utils/time';
import { NotFoundState, phoneOf } from './core/shared';
import CustomerFormModal from './core/CustomerFormModal';
import './core/admin-core.css';

const STATUS_ACTIONS = {
  active: { label: 'Activate', icon: UserCheck, title: 'Activate account?', message: 'The customer will be able to sign in and submit booking requests again.', success: 'Account activated' },
  suspended: { label: 'Suspend', icon: PauseCircle, title: 'Suspend account?', message: 'The customer will not be able to sign in until the account is reactivated. Existing bookings are not changed.', danger: true, success: 'Account suspended' },
  deactivated: { label: 'Deactivate', icon: UserX, title: 'Deactivate account?', message: 'Use this when a customer closes their account. They will not be able to sign in. Booking history is kept.', danger: true, success: 'Account deactivated' },
};

export default function AdminCustomerDetail() {
  const { id } = useParams();
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const c = db.customers.find((x) => x.id === id);
  useTitle(c ? c.name : 'Customer not found');
  const [editOpen, setEditOpen] = useState(false);
  const [pending, setPending] = useState(null);
  const canManage = hasPermission(db, user, 'customers.manage');

  const [runStatus, statusState] = useAction((s) => setCustomerStatus(id, s, actorOf(user)), {
    toast, success: () => STATUS_ACTIONS[pending]?.success, onDone: () => setPending(null),
  });
  const [runFlag, flagState] = useAction(() => toggleCustomerFlag(id, actorOf(user)), {
    toast, success: (r) => (r?.flagged ? 'Customer flagged for staff attention' : 'Flag removed'),
  });

  const data = useMemo(() => {
    if (!c) return null;
    const bookings = db.bookings.filter((b) => b.customerId === c.id).sort((a, b) => b.pickupAt.localeCompare(a.pickupAt));
    const tickets = db.tickets.filter((t) => t.customerId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const ratings = db.ratings.filter((r) => r.customerId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      bookings,
      tickets,
      ratings,
      upcoming: bookings.filter((b) => OPEN_BOOKING_STATUSES.includes(b.status)).length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      openTickets: tickets.filter((t) => OPEN_TICKET_STATUSES.includes(t.status)).length,
      avg: ratings.length ? (ratings.reduce((s, r) => s + r.score, 0) / ratings.length).toFixed(1) : null,
    };
  }, [db, c]);

  if (!c) {
    return (
      <div>
        <PageHeader title="Customer not found" breadcrumb={[{ label: 'Customers', to: '/admin/customers' }, { label: 'Not found' }]} />
        <NotFoundState title="We couldn’t find this customer" backTo="/admin/customers" backLabel="Back to customers" />
      </div>
    );
  }

  const driverName = (did) => db.employees.find((e) => e.id === did)?.name || '—';
  const bookingRef = (bid) => db.bookings.find((b) => b.id === bid)?.reference;
  const statusTargets = ['active', 'suspended', 'deactivated'].filter((s) => s !== c.status);
  const cfg = STATUS_ACTIONS[pending];

  const bookingCols = [
    { key: 'ref', label: 'Reference', render: (b) => <span className="cell-main mono">{b.reference}</span> },
    { key: 'pickup', label: 'Pickup', render: (b) => <span className="small nowrap">{formatDateTime(b.pickupAt)}</span> },
    { key: 'type', label: 'Type', render: (b) => <span className="small">{bookingTypeLabel(db, b.type)}</span> },
    { key: 'route', label: 'Route', render: (b) => <div className="ac-route"><span className="truncate">{b.pickup.address}</span><span className="truncate muted">→ {b.dropoff.address || (b.type === 'hourly' ? `Hourly · ${b.hours} h` : '—')}</span></div> },
    { key: 'status', label: 'Status', render: (b) => <BookingStatusBadge value={b.status} /> },
  ];

  return (
    <div>
      <PageHeader
        breadcrumb={[{ label: 'Customers', to: '/admin/customers' }, { label: c.name }]}
        title={c.name}
        subtitle={`Customer since ${formatDate(c.createdAt)}`}
        actions={<Button variant="primary" icon={Plus} to="/admin/bookings/new">New booking</Button>}
      />

      {c.flagged && <Notice tone="danger" className="mb-4" icon={Flag} title="Flagged customer.">Check internal notes before confirming new bookings.</Notice>}

      <div className="split">
        <div className="stack-lg" style={{ minWidth: 0 }}>
          <Panel>
            <div className="stack">
              <div className="ac-profile">
                <Avatar name={c.name} size="lg" navy />
                <div className="flex-1">
                  <h2>{c.name}</h2>
                  <div className="small muted" style={{ overflowWrap: 'anywhere' }}>{c.email}{c.company ? ` · ${c.company}` : ''}</div>
                  <div className="ac-profile-badges">
                    <AccountStatusBadge value={c.status} />
                    {c.flagged ? <Badge tone="danger">Flagged</Badge> : null}
                    {c.verified ? <Badge tone="ok" noDot>Email verified</Badge> : <Badge tone="neutral" noDot>Not verified</Badge>}
                  </div>
                </div>
              </div>
              <div className="ac-minis">
                <div className="ac-mini"><b>{data.bookings.length}</b><span>Bookings</span></div>
                <div className="ac-mini"><b>{data.upcoming}</b><span>Open / upcoming</span></div>
                <div className="ac-mini"><b>{data.completed}</b><span>Completed</span></div>
                <div className="ac-mini"><b>{data.openTickets}</b><span>Open tickets</span></div>
                <div className="ac-mini"><b>{data.avg ?? '—'}</b><span>Avg rating given</span></div>
              </div>
              {canManage ? (
                <div className="cluster">
                  <Button size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>Edit profile</Button>
                  <Button size="sm" variant={c.flagged ? 'outline' : 'danger'} icon={c.flagged ? FlagOff : Flag} loading={flagState.loading} onClick={() => runFlag()}>
                    {c.flagged ? 'Remove flag' : 'Flag customer'}
                  </Button>
                  {statusTargets.map((s) => {
                    const a = STATUS_ACTIONS[s];
                    return <Button key={s} size="sm" variant={a.danger ? 'danger' : 'outline'} icon={a.icon} onClick={() => setPending(s)}>{a.label}</Button>;
                  })}
                </div>
              ) : (
                <p className="xs muted mb-0">Your role can view this customer but not change the account.</p>
              )}
            </div>
          </Panel>

          <Panel title="Booking history" flush actions={<span className="small muted">{data.bookings.length} total</span>}>
            <DataTable
              columns={bookingCols}
              rows={data.bookings}
              rowLink={(b) => `/admin/bookings/${b.id}`}
              caption={`Bookings for ${c.name}`}
              empty={<EmptyState title="No bookings yet" action={<Button size="sm" variant="primary" icon={Plus} to="/admin/bookings/new">New booking</Button>}>Bookings made by this customer, or by staff on their behalf, appear here.</EmptyState>}
            />
          </Panel>

          <Panel title="Support history" flush>
            {data.tickets.length ? (
              <ul className="list">
                {data.tickets.map((t) => (
                  <li key={t.id}>
                    <Link to={`/admin/tickets/${t.id}`} className="ac-item">
                      <span className="ac-icon-dot gold"><LifeBuoy aria-hidden="true" /></span>
                      <span className="ac-item-main">
                        <span className="ac-item-title">{t.subject}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>
                          {t.reference} · {TICKET_CATEGORIES[t.category]} · opened {formatDateShort(t.createdAt)}{t.bookingId && bookingRef(t.bookingId) ? ` · ${bookingRef(t.bookingId)}` : ''}
                        </span>
                      </span>
                      <span className="ac-item-aside">
                        <TicketStatusBadge value={t.status} />
                        <PriorityBadge value={t.priority} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={LifeBuoy} title="No support requests">This customer hasn’t contacted support.</EmptyState>
            )}
          </Panel>

          <Panel title="Ratings given" flush>
            {data.ratings.length ? (
              <ul className="list">
                {data.ratings.map((r) => (
                  <li key={r.id}>
                    <div className="ac-item">
                      <span className="ac-icon-dot"><Star aria-hidden="true" /></span>
                      <span className="ac-item-main">
                        <span className="ac-item-title"><Stars value={r.score} /> <span>{r.score}/5</span> {r.flagged && <Badge tone="warn">Flagged</Badge>}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>{r.comment ? `“${r.comment}”` : 'No written comment.'}</span>
                        <span className="ac-item-sub" style={{ display: 'block' }}>
                          {bookingRef(r.bookingId) ? <Link to={`/admin/bookings/${r.bookingId}`} style={{ textDecoration: 'underline' }}>{bookingRef(r.bookingId)}</Link> : 'Booking removed'} · Driver {driverName(r.driverId)} · {formatDateShort(r.createdAt)}
                        </span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Star} title="No ratings yet">Ratings appear after completed trips.</EmptyState>
            )}
          </Panel>
        </div>

        <aside className="stack-lg" style={{ minWidth: 0 }}>
          <Panel title="Contact details">
            <KV
              items={[
                ['Email', <a key="e" href={`mailto:${c.email}`} className="row" style={{ gap: 4, textDecoration: 'underline', overflowWrap: 'anywhere' }}><Mail size={14} aria-hidden="true" />{c.email}</a>],
                ['Phone', phoneOf(c) ? <a key="p" href={`tel:${phoneOf(c).replace(/\s/g, '')}`} className="row" style={{ gap: 4, textDecoration: 'underline' }}><Phone size={14} aria-hidden="true" />{phoneOf(c)}</a> : null],
                ['Preferred contact', CONTACT_METHODS[c.contactMethod]],
                ['Company', c.company],
                ['Customer ID', <span key="id" className="mono xs">{c.id}</span>],
              ]}
            />
          </Panel>
          <Panel title="Internal notes" actions={canManage && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditOpen(true)} aria-label="Edit internal notes" />}>
            {c.notes ? <p className="small mb-0" style={{ whiteSpace: 'pre-wrap' }}>{c.notes}</p> : <p className="small muted mb-0">No internal notes.</p>}
          </Panel>
        </aside>
      </div>

      {editOpen && <CustomerFormModal customer={c} onClose={() => setEditOpen(false)} onSaved={() => setEditOpen(false)} />}
      {cfg && (
        <ConfirmDialog
          open
          title={cfg.title}
          message={cfg.message}
          confirmLabel={cfg.label}
          danger={cfg.danger}
          loading={statusState.loading}
          onClose={() => setPending(null)}
          onConfirm={() => runStatus(pending)}
        >
          <p className="small muted mb-0">{c.name} · currently {c.status}</p>
          {statusState.error && <Notice tone="danger" className="mt-4">{statusState.error}</Notice>}
        </ConfirmDialog>
      )}
    </div>
  );
}
