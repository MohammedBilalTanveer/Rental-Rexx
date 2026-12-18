// Support tickets, ratings/feedback, notifications, contact messages (demo).
import { TICKET_STATUS_META, TICKET_CATEGORIES } from '../data/constants';
import { mutate, uid, nowIso, logActivity, notify, staffIds, ServiceError, actorOf } from './core';

// ---------------------------------------------------------------- Tickets
export async function createTicket({ customerId, bookingId, category, priority = 'normal', subject, description, source = 'customer_portal' }, actor) {
  const e = {};
  if (!TICKET_CATEGORIES[category]) e.category = 'Choose a category.';
  if (!subject?.trim()) e.subject = 'Add a subject.';
  if (!description?.trim()) e.description = 'Describe the issue.';
  if (Object.keys(e).length) throw new ServiceError('Please check the highlighted fields.', e);
  return mutate((draft) => {
    const n = draft.tickets.reduce((m, t) => Math.max(m, Number(t.reference.split('-')[1]) || 0), 1040) + 1;
    const t = {
      id: uid('tk'), reference: `TK-${n}`, createdAt: nowIso(), updatedAt: nowIso(), customerId, bookingId: bookingId || null,
      category, priority, status: 'open', assigneeId: null, subject: subject.trim(), description: description.trim(), escalated: false, source,
      activity: [{ id: uid('ta'), at: nowIso(), by: actor, type: 'created', text: 'Ticket created.', internal: false }],
    };
    draft.tickets.unshift(t);
    notify(draft, staffIds(draft, ['support']), { type: 'ticket', title: 'New support ticket', body: `${t.reference} · ${t.subject}`, link: `/support/tickets/${t.id}` });
    if (customerId && actor.role !== 'customer') notify(draft, customerId, { type: 'ticket', title: 'Support request opened', body: `${t.reference} · ${t.subject}`, link: '/account/support' });
    logActivity(draft, actor, 'ticket.created', 'ticket', t.id, `Ticket ${t.reference} opened`);
    return t;
  });
}

const touch = (t, actor, type, text, internal = true) => {
  t.activity.push({ id: uid('ta'), at: nowIso(), by: actor, type, text, internal });
  t.updatedAt = nowIso();
};

export async function assignTicket(id, assigneeId, actor) {
  return mutate((draft) => {
    const t = draft.tickets.find((x) => x.id === id);
    const a = draft.employees.find((e) => e.id === assigneeId);
    t.assigneeId = assigneeId || null;
    if (t.status === 'open' && assigneeId) t.status = 'assigned';
    touch(t, actor, 'assignment', assigneeId ? `Assigned to ${a?.name}.` : 'Unassigned.');
    if (assigneeId && assigneeId !== actor.id) notify(draft, assigneeId, { type: 'ticket', title: 'Ticket assigned to you', body: `${t.reference} · ${t.subject}`, link: `/support/tickets/${t.id}` });
    logActivity(draft, actor, 'ticket.assign', 'ticket', id, `${t.reference} assigned to ${a?.name || 'nobody'}`);
    return t;
  }, 250);
}

export async function setTicketStatus(id, status, actor, note = '') {
  return mutate((draft) => {
    const t = draft.tickets.find((x) => x.id === id);
    const from = t.status;
    t.status = status;
    touch(t, actor, 'status', `Status changed from ${TICKET_STATUS_META[from].label} to ${TICKET_STATUS_META[status].label}.${note ? ` ${note}` : ''}`, false);
    if (['resolved', 'closed', 'waiting'].includes(status) && t.customerId)
      notify(draft, t.customerId, { type: 'ticket', title: `Support request ${TICKET_STATUS_META[status].label.toLowerCase()}`, body: `${t.reference} · ${t.subject}`, link: '/account/support' });
    logActivity(draft, actor, 'ticket.status', 'ticket', id, `${t.reference}: ${TICKET_STATUS_META[from].label} → ${TICKET_STATUS_META[status].label}`);
    return t;
  }, 250);
}

export async function setTicketPriority(id, priority, actor) {
  return mutate((draft) => {
    const t = draft.tickets.find((x) => x.id === id);
    t.priority = priority;
    touch(t, actor, 'note', `Priority set to ${priority}.`);
    return t;
  }, 200);
}

/** Internal note (staff only) or recorded customer communication. */
export async function addTicketEntry(id, { type, text, channel }, actor) {
  if (!text?.trim()) throw new ServiceError('Write something first.');
  return mutate((draft) => {
    const t = draft.tickets.find((x) => x.id === id);
    const internal = type === 'note';
    touch(t, actor, type, channel ? `[${channel}] ${text.trim()}` : text.trim(), internal);
    if (type === 'communication' && t.status === 'open') t.status = 'in_progress';
    logActivity(draft, actor, `ticket.${type}`, 'ticket', id, `${type === 'note' ? 'Internal note' : 'Customer communication'} on ${t.reference}`);
    return t;
  }, 250);
}

/** Customer replies to their own ticket. */
export async function customerReply(id, text, user) {
  if (!text?.trim()) throw new ServiceError('Write a message first.');
  return mutate((draft) => {
    const t = draft.tickets.find((x) => x.id === id && x.customerId === user.id);
    touch(t, actorOf(user), 'communication', text.trim(), false);
    if (t.status === 'waiting' || t.status === 'resolved') t.status = 'in_progress';
    notify(draft, t.assigneeId ? [t.assigneeId] : staffIds(draft, ['support']), { type: 'ticket', title: 'Customer replied', body: `${t.reference} · ${t.subject}`, link: `/support/tickets/${t.id}` });
    return t;
  }, 300);
}

export async function escalateTicket(id, reason, actor) {
  if (!reason?.trim()) throw new ServiceError('Add a reason for escalation.');
  return mutate((draft) => {
    const t = draft.tickets.find((x) => x.id === id);
    t.escalated = true;
    if (t.priority === 'low' || t.priority === 'normal') t.priority = 'high';
    touch(t, actor, 'escalation', `Escalated to administrators: ${reason.trim()}`);
    notify(draft, staffIds(draft, ['admin', 'superadmin']), { type: 'ticket', title: 'Ticket escalated', body: `${t.reference} · ${t.subject}`, link: `/admin/tickets/${t.id}` });
    logActivity(draft, actor, 'ticket.escalate', 'ticket', id, `${t.reference} escalated`);
    return t;
  }, 300);
}

// ---------------------------------------------------------------- Ratings
export async function submitRating(bookingId, { score, comment }, user) {
  if (!(score >= 1 && score <= 5)) throw new ServiceError('Choose a rating from 1 to 5 stars.');
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === bookingId && x.customerId === user.id);
    if (!b || b.status !== 'completed') throw new ServiceError('Only completed trips can be rated.');
    if (draft.ratings.some((r) => r.bookingId === bookingId)) throw new ServiceError('You have already rated this trip.');
    const r = { id: uid('rat'), bookingId, customerId: user.id, driverId: b.driverId, vehicleId: b.vehicleId, score, comment: comment?.trim() || '', createdAt: nowIso(), flagged: score <= 2, reviewNotes: [], reviewOutcome: '' };
    draft.ratings.unshift(r);
    if (score <= 2) notify(draft, staffIds(draft, ['support']), { type: 'ticket', title: 'Low rating received', body: `${b.reference}: ${score}★ — flagged for follow-up.`, link: '/support/ratings' });
    logActivity(draft, actorOf(user), 'rating.created', 'rating', r.id, `${score}★ rating on ${b.reference}`);
    return r;
  }, 400);
}

export async function toggleRatingFlag(id, actor) {
  return mutate((draft) => {
    const r = draft.ratings.find((x) => x.id === id);
    r.flagged = !r.flagged;
    logActivity(draft, actor, 'rating.flag', 'rating', id, `${r.flagged ? 'Flagged' : 'Unflagged'} feedback for follow-up`);
    return r;
  }, 200);
}

export async function addRatingReview(id, { text, outcome }, actor) {
  if (!text?.trim() && !outcome) throw new ServiceError('Add a note or outcome.');
  return mutate((draft) => {
    const r = draft.ratings.find((x) => x.id === id);
    if (text?.trim()) r.reviewNotes.push({ at: nowIso(), by: actor.name, text: text.trim() });
    if (outcome) { r.reviewOutcome = outcome; if (outcome !== 'pending') r.flagged = false; }
    logActivity(draft, actor, 'rating.review', 'rating', id, 'Service review recorded');
    return r;
  }, 250);
}

// ---------------------------------------------------------------- Notifications
export const notificationsFor = (db, userId) => db.notifications.filter((n) => n.userId === userId).sort((a, b) => b.at.localeCompare(a.at));

export async function markNotificationRead(id) {
  return mutate((draft) => {
    const n = draft.notifications.find((x) => x.id === id);
    if (n) n.read = true;
  }, 0);
}
export async function markAllNotificationsRead(userId) {
  return mutate((draft) => {
    draft.notifications.forEach((n) => { if (n.userId === userId) n.read = true; });
  }, 100);
}

// ---------------------------------------------------------------- Public contact form
export async function submitContactMessage({ name, email, phone, subject, message }) {
  const e = {};
  if (!name?.trim()) e.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || '')) e.email = 'Enter a valid email.';
  if (!message?.trim()) e.message = 'Enter a message.';
  if (Object.keys(e).length) throw new ServiceError('Please check the highlighted fields.', e);
  return mutate((draft) => {
    const m = { id: uid('msg'), at: nowIso(), name: name.trim(), email: email.trim(), phone: phone || '', subject: subject || '', message: message.trim(), handled: false };
    draft.contactMessages.unshift(m);
    notify(draft, staffIds(draft, ['support', 'admin']), { type: 'system', title: 'Website enquiry (demo)', body: `${m.name}: ${m.subject || m.message.slice(0, 60)}`, link: '/admin/settings' });
    return m;
  }, 700);
}
