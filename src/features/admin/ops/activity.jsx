// Activity-log helpers shared by the admin activity and super admin screens.
import { RoleBadge, Badge } from '../../../components/ui';

export const ENTITY_LABELS = { booking: 'Booking', ticket: 'Support ticket', vehicle: 'Vehicle', customer: 'Customer', employee: 'Employee', settings: 'Settings', role: 'Role', rating: 'Rating' };

export function ActorBadge({ role }) {
  if (role === 'system') return <Badge tone="neutral" noDot>System</Badge>;
  if (role === 'guest') return <Badge tone="neutral" noDot>Website guest</Badge>;
  return <RoleBadge role={role} />;
}

/** Link to the entity an activity entry refers to (admin portal routes). */
export function entityLink(a, db, user) {
  const id = a.entityId;
  switch (a.entityType) {
    case 'booking': { const b = db.bookings.find((x) => x.id === id); return b ? { to: `/admin/bookings/${id}`, label: b.reference } : null; }
    case 'ticket': { const t = db.tickets.find((x) => x.id === id); return t ? { to: `/admin/tickets/${id}`, label: t.reference } : null; }
    case 'vehicle': { const v = db.vehicles.find((x) => x.id === id); return v ? { to: `/admin/fleet/${id}`, label: v.registration } : null; }
    case 'customer': { const c = db.customers.find((x) => x.id === id); return c ? { to: `/admin/customers/${id}`, label: c.name } : null; }
    case 'employee': { const e = db.employees.find((x) => x.id === id); return e ? { to: `/admin/employees/${id}`, label: e.name } : null; }
    case 'settings': return { to: '/admin/settings', label: 'Settings' };
    case 'role': return user?.role === 'superadmin' ? { to: '/admin/system/roles', label: 'Roles' } : null;
    default: return null;
  }
}

