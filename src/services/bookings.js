// Booking + trip services for Rentel Rexx (demo data layer).
import {
  BOOKING_STATUS_META, TRIP_FLOW, TRIP_STATUS_META, DRIVER_REPORT_TYPES, OPEN_BOOKING_STATUSES, ROLES,
} from '../data/constants';
import { mutate, uid, nowIso, logActivity, notify, staffIds, ServiceError, makeReference, actorOf } from './core';
import { toDateInput, formatDateTime, minutesBetween } from '../utils/time';

const MIN = 60000;
const norm = (s) => String(s || '').toLowerCase();

// =========================================================== Queries (pure)

export const getBooking = (db, id) => db.bookings.find((b) => b.id === id || b.reference === id) || null;

export const bookingsForCustomer = (db, customerId) =>
  db.bookings.filter((b) => b.customerId === customerId).sort((a, b) => b.pickupAt.localeCompare(a.pickupAt));

export const bookingsForDriver = (db, driverId) =>
  db.bookings.filter((b) => b.driverId === driverId).sort((a, b) => a.pickupAt.localeCompare(b.pickupAt));

/** Estimated time the vehicle is occupied, used for basic conflict checks. */
export function occupiedWindow(b) {
  const start = new Date(b.pickupAt).getTime() - 30 * MIN; // travel to pickup buffer
  let end;
  if (b.type === 'hourly' && b.hours) end = new Date(b.pickupAt).getTime() + b.hours * 60 * MIN;
  else if (b.type === 'return' && b.returnAt) end = new Date(b.returnAt).getTime() + 90 * MIN;
  else end = new Date(b.pickupAt).getTime() + 90 * MIN;
  return { start, end: end + 15 * MIN };
}

/**
 * Basic scheduling conflicts for assigning a driver/vehicle to booking `b`.
 * Returns [{ kind: 'driver'|'vehicle'|'status'|'capacity'|'documents', message, bookingId? }]
 */
export function findConflicts(db, b, { driverId, vehicleId }) {
  const out = [];
  if (!b) return out;
  const w = occupiedWindow(b);
  const overlapping = db.bookings.filter(
    (o) => o.id !== b.id && OPEN_BOOKING_STATUSES.includes(o.status) && (() => { const x = occupiedWindow(o); return x.start < w.end && w.start < x.end; })()
  );
  if (driverId) {
    const d = db.employees.find((e) => e.id === driverId);
    if (d && d.status !== 'active') out.push({ kind: 'status', message: `${d.name}'s account is ${d.status}.` });
    if (d && d.availability === 'off_duty') out.push({ kind: 'status', message: `${d.name} is currently marked off duty.` });
    overlapping.filter((o) => o.driverId === driverId).forEach((o) =>
      out.push({ kind: 'driver', bookingId: o.id, message: `${d ? d.name : 'Driver'} is already assigned to ${o.reference} at ${formatDateTime(o.pickupAt)}.` })
    );
  }
  if (vehicleId) {
    const v = db.vehicles.find((x) => x.id === vehicleId);
    if (v && (v.status === 'in_service' || v.status === 'inactive')) out.push({ kind: 'status', message: `${v.registration} is marked ${v.status === 'in_service' ? 'in service / maintenance' : 'inactive'}.` });
    if (v && b.passengers > v.passengers) out.push({ kind: 'capacity', message: `${v.registration} seats ${v.passengers} passengers; this booking has ${b.passengers}.` });
    if (v) {
      const expired = (v.documents || []).filter((doc) => doc.expiresOn && new Date(doc.expiresOn).getTime() < new Date(b.pickupAt).getTime());
      expired.forEach((doc) => out.push({ kind: 'documents', message: `${v.registration}: ${doc.name} expires before this pickup.` }));
    }
    overlapping.filter((o) => o.vehicleId === vehicleId).forEach((o) =>
      out.push({ kind: 'vehicle', bookingId: o.id, message: `${v ? v.registration : 'Vehicle'} is already allocated to ${o.reference} at ${formatDateTime(o.pickupAt)}.` })
    );
  }
  return out;
}

/**
 * Punctuality of the driver's recorded arrival vs scheduled pickup.
 * Returns { key: 'early'|'on_time'|'delayed'|'not_recorded'|'pending', minutes, source: 'driver'|'gps'|null }
 */
export function punctuality(b, graceMinutes = 5, now = Date.now()) {
  if (!b) return { key: 'pending', minutes: null, source: null };
  const recorded = b.arrivedAt || b.gpsArrivalAt;
  const source = b.arrivedAt ? 'driver' : b.gpsArrivalAt ? 'gps' : null;
  if (!recorded) {
    const due = new Date(b.pickupAt).getTime();
    const progressed = ['picked_up', 'started', 'completed', 'no_show'].includes(b.tripStatus) || b.status === 'completed';
    if (progressed) return { key: 'not_recorded', minutes: null, source: null };
    const open = OPEN_BOOKING_STATUSES.includes(b.status);
    // Overdue and still no arrival: treat as delayed (overdue = true distinguishes it from a recorded late arrival).
    if (open && now > due + graceMinutes * MIN) return { key: 'delayed', minutes: minutesBetween(b.pickupAt, now), source: null, overdue: true };
    if (!open && now > due) return { key: 'not_recorded', minutes: null, source: null };
    return { key: 'pending', minutes: null, source: null };
  }
  const minutes = minutesBetween(b.pickupAt, recorded); // positive = late
  let key = 'on_time';
  if (minutes < -1) key = 'early';
  if (minutes > graceMinutes) key = 'delayed';
  return { key, minutes, source };
}

/** True if booking needs operations attention (unassigned soon, delayed, reports). */
export function needsAttention(db, b, now = Date.now()) {
  if (!OPEN_BOOKING_STATUSES.includes(b.status)) return null;
  const t = new Date(b.pickupAt).getTime();
  if (['requested', 'under_review'].includes(b.status)) return 'Awaiting review';
  if (!b.driverId && t - now < 24 * 60 * MIN) return 'No driver assigned';
  const p = punctuality(b, db.settings.gracePeriodMinutes, now);
  if (p.key === 'delayed') return 'Delayed pickup';
  if (b.reports?.some((r) => now - new Date(r.at).getTime() < 6 * 60 * MIN)) return 'Driver report';
  if (b.tripStatus === 'assigned' && t - now < 3 * 60 * MIN) return 'Not yet acknowledged';
  return null;
}

/** Search + filter helper used by admin, ops and support tables. */
export function filterBookings(db, { q = '', status = '', dateFrom = '', dateTo = '', driverId = '', vehicleId = '', type = '', customerId = '' } = {}) {
  const query = norm(q).trim();
  return db.bookings
    .filter((b) => {
      if (status === 'open' && !OPEN_BOOKING_STATUSES.includes(b.status)) return false;
      if (status && status !== 'open' && b.status !== status) return false;
      if (type && b.type !== type) return false;
      if (customerId && b.customerId !== customerId) return false;
      if (driverId === 'unassigned' ? b.driverId : driverId && b.driverId !== driverId) return false;
      if (vehicleId && b.vehicleId !== vehicleId) return false;
      const d = toDateInput(b.pickupAt);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      if (query) {
        const driver = db.employees.find((e) => e.id === b.driverId);
        const vehicle = db.vehicles.find((v) => v.id === b.vehicleId);
        const hay = [b.reference, b.customer.name, b.customer.email, b.customer.phone, b.pickup.address, b.dropoff.address, driver?.name, vehicle?.registration].map(norm).join(' ');
        if (!hay.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => a.pickupAt.localeCompare(b.pickupAt));
}

// =========================================================== Validation

export function validateBookingRequest(f, settings, now = Date.now()) {
  const e = {};
  const enabledTypes = settings.bookingTypes.filter((t) => t.enabled).map((t) => t.id);
  if (!enabledTypes.includes(f.type)) e.type = 'Choose a booking type.';
  if (!f.pickup?.address?.trim()) e.pickupAddress = 'Enter the pickup address.';
  if (f.type !== 'hourly' && !f.dropoff?.address?.trim()) e.dropoffAddress = 'Enter the drop-off address.';
  if (!f.pickupAt) e.pickupDate = 'Choose a pickup date and time.';
  else if (new Date(f.pickupAt).getTime() <= now) e.pickupDate = 'Pickup must be in the future (Melbourne time).';
  else if (new Date(f.pickupAt).getTime() < now + (settings.minimumNoticeHours || 0) * 60 * MIN)
    e.pickupDate = `Please allow at least ${settings.minimumNoticeHours} hours' notice.`;
  if (f.type === 'return') {
    if (!f.returnAt) e.returnDate = 'Choose a return date and time.';
    else if (f.pickupAt && new Date(f.returnAt) <= new Date(f.pickupAt)) e.returnDate = 'Return must be after the pickup time.';
  }
  if (f.type === 'hourly') {
    const h = Number(f.hours);
    const { min, max } = settings.hourlyLimits;
    if (!h || h <= 0 || !Number.isFinite(h)) e.hours = 'Enter the number of hours.';
    else if (h < min || h > max) e.hours = `Hourly hire is between ${min} and ${max} hours.`;
  }
  if (f.type === 'airport') {
    if (!f.airport?.airportId) e.airport = 'Choose the airport.';
    if (!f.airport?.terminal) e.terminal = 'Choose the terminal.';
    if (f.airport?.direction === 'pickup' && !f.airport?.flightNumber?.trim()) e.flightNumber = 'Enter your flight number for airport pickups.';
    else if (f.airport?.flightNumber && !/^[A-Za-z0-9]{2}\s?\d{1,4}[A-Za-z]?$/.test(f.airport.flightNumber.trim())) e.flightNumber = 'Use a format like QF 401.';
  }
  return e;
}

// =========================================================== Mutations

const statusLabel = (s) => BOOKING_STATUS_META[s]?.label || s;
const pushHistory = (b, actor, action, detail = '') => {
  b.history.push({ at: nowIso(), by: actor, action, detail });
  b.updatedAt = nowIso();
};

/** Customer (or guest) submits a booking request from the public form. */
export async function submitBooking(form, user) {
  return mutate((draft) => {
    const errors = validateBookingRequest(form, draft.settings);
    if (Object.keys(errors).length) throw new ServiceError('Please review the highlighted fields.', errors);
    const actor = user ? actorOf(user) : { id: 'guest', name: form.customer.name, role: 'guest' };
    let ref = makeReference();
    while (draft.bookings.some((b) => b.reference === ref)) ref = makeReference();
    const booking = {
      id: uid('bk'),
      reference: ref,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      source: form.source || 'website',
      customerId: user?.role === ROLES.CUSTOMER ? user.id : draft.customers.find((c) => norm(c.email) === norm(form.customer.email))?.id ?? null,
      customer: { ...form.customer },
      type: form.type,
      pickup: { address: form.pickup.address.trim(), instructions: form.pickup.instructions || '' },
      dropoff: { address: form.type === 'hourly' ? form.dropoff?.address || '' : form.dropoff.address.trim() },
      stops: (form.stops || []).map((s) => s.trim()).filter(Boolean),
      pickupAt: form.pickupAt,
      returnAt: form.type === 'return' ? form.returnAt : null,
      hours: form.type === 'hourly' ? Number(form.hours) : null,
      airport: form.type === 'airport' ? { ...form.airport, name: draft.settings.airports.find((a) => a.id === form.airport.airportId)?.label } : null,
      vehicleCategory: form.vehicleCategory,
      requestedVehicleId: form.requestedVehicleId || null,
      passengers: Number(form.passengers) || 1,
      luggage: { standard: Number(form.luggage?.standard) || 0, large: Number(form.luggage?.large) || 0 },
      childSeats: { count: Number(form.childSeats?.count) || 0, notes: form.childSeats?.notes || '' },
      accessibility: form.accessibility || '',
      specialRequests: form.specialRequests || '',
      notes: form.notes || '',
      status: 'requested',
      driverId: null,
      vehicleId: null,
      tripStatus: null,
      arrivedAt: null,
      gpsArrivalAt: null,
      completedAt: null,
      cancellationReason: '',
      history: [{ at: nowIso(), by: actor, action: 'Booking request submitted', detail: form.source === 'admin' ? 'Created by staff.' : 'Submitted via the Rentel Rexx website (demo).' }],
      internalNotes: [],
      reports: [],
      isDemoSubmission: true,
    };
    draft.bookings.push(booking);
    if (booking.customerId) notify(draft, booking.customerId, { type: 'booking', title: 'Booking request received', body: `We have received request ${ref}. Rentel Rexx will confirm the details with you.`, link: `/account/bookings/${booking.id}` });
    notify(draft, staffIds(draft, ['admin', 'superadmin', 'dispatcher']), { type: 'booking', title: 'New booking request', body: `${ref} from ${booking.customer.name}.`, link: `/admin/bookings/${booking.id}` });
    logActivity(draft, actor, 'booking.created', 'booking', booking.id, `New booking request ${ref}`);
    return booking;
  }, 900);
}

/** Admin/dispatcher status change: confirm, under review, reject, cancel, complete. */
export async function setBookingStatus(id, status, actor, reason = '') {
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    if (!b) throw new ServiceError('Booking not found.');
    if ((status === 'driver_assigned') && !b.driverId) throw new ServiceError('Assign a driver first.');
    const from = b.status;
    b.status = status;
    if (status === 'cancelled' || status === 'rejected') {
      b.cancellationReason = reason;
      if (b.tripStatus && b.tripStatus !== 'completed') b.tripStatus = 'cancelled';
    }
    if (status === 'completed' && !b.completedAt) { b.completedAt = nowIso(); if (b.driverId) b.tripStatus = 'completed'; }
    pushHistory(b, actor, `Status changed from ${statusLabel(from)} to ${statusLabel(status)}`, reason);
    const custMsg = {
      confirmed: ['Booking confirmed', `Your booking ${b.reference} has been confirmed by Rentel Rexx.`],
      cancelled: ['Booking cancelled', `Booking ${b.reference} has been cancelled.${reason ? ` Reason: ${reason}` : ''}`],
      rejected: ['Booking request update', `Unfortunately we cannot fulfil ${b.reference}.${reason ? ` ${reason}` : ''}`],
      under_review: ['Booking under review', `Our team is reviewing ${b.reference}.`],
    }[status];
    if (custMsg && b.customerId) notify(draft, b.customerId, { type: 'booking', title: custMsg[0], body: custMsg[1], link: `/account/bookings/${b.id}` });
    if ((status === 'cancelled' || status === 'rejected') && b.driverId) notify(draft, b.driverId, { type: 'assignment', title: 'Trip cancelled', body: `${b.reference} has been cancelled.`, link: `/driver/trips/${b.id}` });
    logActivity(draft, actor, 'booking.status', 'booking', b.id, `${b.reference}: ${statusLabel(from)} → ${statusLabel(status)}`);
    return b;
  });
}

/** Manual dispatch: assign or change driver and vehicle. */
export async function assignBooking(id, { driverId, vehicleId }, actor) {
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    if (!b) throw new ServiceError('Booking not found.');
    if (['completed', 'cancelled', 'rejected'].includes(b.status)) throw new ServiceError('This booking is closed and cannot be reassigned.');
    const d = draft.employees.find((e) => e.id === driverId);
    const v = draft.vehicles.find((x) => x.id === vehicleId);
    if (!d || d.role !== 'driver') throw new ServiceError('Choose a driver.');
    if (!v) throw new ServiceError('Choose a vehicle.');
    const prevDriver = b.driverId;
    const changedDriver = prevDriver && prevDriver !== driverId;
    b.driverId = driverId;
    b.vehicleId = vehicleId;
    if (!b.tripStatus || changedDriver || b.tripStatus === 'cancelled') b.tripStatus = 'assigned';
    if (['requested', 'under_review', 'confirmed'].includes(b.status)) b.status = 'driver_assigned';
    pushHistory(b, actor, prevDriver ? 'Assignment changed' : 'Driver and vehicle assigned', `${d.name} · ${v.registration} (${v.make} ${v.model})`);
    if (v.status === 'available') v.status = 'assigned';
    notify(draft, driverId, { type: 'assignment', title: 'New assignment', body: `${b.reference} — pickup ${formatDateTime(b.pickupAt)} from ${b.pickup.address}.`, link: `/driver/trips/${b.id}` });
    if (changedDriver) notify(draft, prevDriver, { type: 'assignment', title: 'Assignment removed', body: `${b.reference} has been reassigned to another driver.`, link: '/driver/trips' });
    if (b.customerId) notify(draft, b.customerId, { type: 'trip', title: 'Chauffeur assigned', body: `${d.name} will be your Rentel Rexx chauffeur for ${b.reference}.`, link: `/account/bookings/${b.id}` });
    logActivity(draft, actor, 'booking.assign', 'booking', b.id, `${prevDriver ? 'Reassigned' : 'Assigned'} ${d.name} · ${v.registration} to ${b.reference}`);
    return b;
  });
}

export async function unassignBooking(id, actor) {
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    if (!b?.driverId) return b;
    const prev = b.driverId;
    b.driverId = null;
    b.vehicleId = null;
    b.tripStatus = null;
    if (b.status === 'driver_assigned') b.status = 'confirmed';
    pushHistory(b, actor, 'Driver and vehicle unassigned');
    notify(draft, prev, { type: 'assignment', title: 'Assignment removed', body: `${b.reference} is no longer assigned to you.`, link: '/driver/trips' });
    logActivity(draft, actor, 'booking.unassign', 'booking', b.id, `Unassigned driver from ${b.reference}`);
    return b;
  });
}

export async function rescheduleBooking(id, { pickupAt, returnAt }, actor, reason = '') {
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    if (!b) throw new ServiceError('Booking not found.');
    if (!pickupAt) throw new ServiceError('Choose a new pickup time.');
    if (b.type === 'return' && returnAt && new Date(returnAt) <= new Date(pickupAt)) throw new ServiceError('Return must be after pickup.');
    const old = b.pickupAt;
    b.pickupAt = pickupAt;
    if (b.type === 'return' && returnAt) b.returnAt = returnAt;
    pushHistory(b, actor, 'Booking rescheduled', `${formatDateTime(old)} → ${formatDateTime(pickupAt)}${reason ? ` · ${reason}` : ''}`);
    if (b.customerId) notify(draft, b.customerId, { type: 'booking', title: 'Booking time updated', body: `${b.reference} is now scheduled for ${formatDateTime(pickupAt)}.`, link: `/account/bookings/${b.id}` });
    if (b.driverId) notify(draft, b.driverId, { type: 'assignment', title: 'Trip time changed', body: `${b.reference} now picks up at ${formatDateTime(pickupAt)}.`, link: `/driver/trips/${b.id}` });
    logActivity(draft, actor, 'booking.reschedule', 'booking', b.id, `Rescheduled ${b.reference}`);
    return b;
  });
}

export async function addBookingNote(id, text, actor) {
  if (!text?.trim()) throw new ServiceError('Write a note first.');
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    b.internalNotes.push({ id: uid('bn'), at: nowIso(), by: actor, text: text.trim() });
    b.updatedAt = nowIso();
    logActivity(draft, actor, 'booking.note', 'booking', b.id, `Note added to ${b.reference}`);
    return b;
  }, 250);
}

/** Edit booking request details (admin) — partial update of journey/passenger fields. */
export async function updateBookingDetails(id, patch, actor) {
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    Object.assign(b, patch);
    pushHistory(b, actor, 'Booking details edited');
    logActivity(draft, actor, 'booking.edit', 'booking', b.id, `Edited ${b.reference}`);
    return b;
  });
}

/** Driver advances trip progress. Only the next step in TRIP_FLOW is allowed. */
export async function advanceTrip(id, next, actor) {
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    if (!b) throw new ServiceError('Trip not found.');
    if (actor.role === 'driver' && b.driverId !== actor.id) throw new ServiceError('This trip is not assigned to you.');
    const i = TRIP_FLOW.indexOf(b.tripStatus);
    if (TRIP_FLOW[i + 1] !== next) throw new ServiceError('That step is not available yet.');
    b.tripStatus = next;
    if (next === 'arrived') b.arrivedAt = nowIso();
    if (next === 'picked_up' || next === 'started') b.status = 'in_progress';
    if (next === 'completed') {
      b.status = 'completed';
      b.completedAt = nowIso();
      const v = draft.vehicles.find((x) => x.id === b.vehicleId);
      const stillBusy = draft.bookings.some((o) => o.id !== b.id && o.vehicleId === b.vehicleId && ['in_progress'].includes(o.status));
      if (v && v.status === 'assigned' && !stillBusy) v.status = 'available';
    }
    const d = draft.employees.find((e) => e.id === b.driverId);
    if (d) d.availability = next === 'completed' ? 'available' : ['en_route', 'arrived', 'picked_up', 'started'].includes(next) ? 'on_trip' : d.availability;
    pushHistory(b, actor, TRIP_STATUS_META[next].label);
    const cust = {
      en_route: ['Chauffeur on the way', `Your chauffeur is en route for ${b.reference}.`],
      arrived: ['Chauffeur has arrived', `Your chauffeur has arrived at the pickup point for ${b.reference}.`],
      completed: ['Trip completed', `Thank you for travelling with Rentel Rexx. You can rate trip ${b.reference}.`],
    }[next];
    if (cust && b.customerId) notify(draft, b.customerId, { type: 'trip', title: cust[0], body: cust[1], link: `/account/bookings/${b.id}` });
    logActivity(draft, actor, 'trip.status', 'booking', b.id, `${TRIP_STATUS_META[next].label} — ${b.reference}`);
    return b;
  }, 300);
}

/** Driver reports delay / no-show / cancellation / vehicle issue / incident. */
export async function reportTripIssue(id, { type, text, delayMinutes }, actor) {
  if (!DRIVER_REPORT_TYPES[type]) throw new ServiceError('Choose what you are reporting.');
  if (type === 'delay' && !(Number(delayMinutes) > 0)) throw new ServiceError('Enter the expected delay in minutes.', { delayMinutes: 'Enter minutes.' });
  if (type !== 'delay' && !text?.trim()) throw new ServiceError('Add a short description.', { text: 'Describe what happened.' });
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id);
    if (!b) throw new ServiceError('Trip not found.');
    const r = { id: uid('rep'), type, at: nowIso(), by: actor, text: (text || '').trim(), delayMinutes: type === 'delay' ? Number(delayMinutes) : null };
    b.reports.push(r);
    const label = DRIVER_REPORT_TYPES[type];
    pushHistory(b, actor, `${label} reported`, r.delayMinutes ? `~${r.delayMinutes} min. ${r.text}` : r.text);
    if (type === 'no_show') { b.tripStatus = 'no_show'; b.status = 'cancelled'; b.cancellationReason = 'Passenger no-show reported by driver.'; }
    if (type === 'cancellation') { b.tripStatus = 'cancelled'; b.status = 'cancelled'; b.cancellationReason = r.text || 'Cancelled — reported by driver.'; }
    if (type === 'vehicle_issue') {
      const v = draft.vehicles.find((x) => x.id === b.vehicleId);
      if (v) v.maintenanceNotes.unshift({ at: nowIso(), by: actor.name, text: `Driver report (${b.reference}): ${r.text}` });
    }
    const ops = staffIds(draft, ['admin', 'superadmin', 'dispatcher', 'support']);
    notify(draft, ops, { type: 'trip', title: `${label} reported`, body: `${b.reference}: ${r.delayMinutes ? `~${r.delayMinutes} min delay. ` : ''}${r.text}`.trim(), link: `/ops/bookings/${b.id}` });
    if (type === 'delay' && b.customerId) notify(draft, b.customerId, { type: 'trip', title: 'Your chauffeur is running late', body: `Expected delay of about ${r.delayMinutes} minutes for ${b.reference}. We apologise for the inconvenience.`, link: `/account/bookings/${b.id}` });
    logActivity(draft, actor, 'trip.report', 'booking', b.id, `${label} reported on ${b.reference}`);
    return b;
  }, 400);
}

/** Customer asks to cancel or change — creates a history entry and staff notification; status unchanged. */
export async function customerChangeRequest(id, { kind, message }, user) {
  if (!message?.trim()) throw new ServiceError('Tell us what you would like to change.', { message: 'Required.' });
  return mutate((draft) => {
    const b = draft.bookings.find((x) => x.id === id && x.customerId === user.id);
    if (!b) throw new ServiceError('Booking not found.');
    const actor = actorOf(user);
    if (kind === 'cancel' && ['requested', 'under_review'].includes(b.status)) {
      b.status = 'cancelled';
      b.cancellationReason = `Withdrawn by customer: ${message.trim()}`;
      pushHistory(b, actor, 'Request withdrawn by customer', message.trim());
    } else {
      pushHistory(b, actor, kind === 'cancel' ? 'Cancellation requested by customer' : 'Change requested by customer', message.trim());
      b.internalNotes.push({ id: uid('bn'), at: nowIso(), by: actor, text: `[Customer ${kind === 'cancel' ? 'cancellation' : 'change'} request] ${message.trim()}` });
    }
    notify(draft, staffIds(draft, ['admin', 'superadmin', 'dispatcher', 'support']), { type: 'booking', title: kind === 'cancel' ? 'Cancellation request' : 'Change request', body: `${b.reference} — ${b.customer.name}: ${message.trim()}`, link: `/admin/bookings/${b.id}` });
    logActivity(draft, actor, 'booking.customer_request', 'booking', b.id, `${kind === 'cancel' ? 'Cancellation' : 'Change'} request on ${b.reference}`);
    return b;
  });
}

export const tripNextStep = (b) => {
  const i = TRIP_FLOW.indexOf(b?.tripStatus);
  return i >= 0 && i < TRIP_FLOW.length - 1 ? TRIP_FLOW[i + 1] : null;
};
