// Report calculations over the demo data. Figures are derived from SAMPLE data only.
import { toDateInput, formatDateShort } from '../utils/time';
import { punctuality } from './bookings';
import { OPEN_TICKET_STATUSES } from '../data/constants';

const DAY = 86400000;

export function inRange(iso, from, to) {
  const d = toDateInput(iso);
  return (!from || d >= from) && (!to || d <= to);
}

/** Bookings per pickup day for a range (inclusive). Returns [{ date, label, total, completed, cancelled }]. */
export function bookingVolumeByDay(db, from, to, { driverId, vehicleId } = {}) {
  const start = new Date(`${from}T12:00:00Z`).getTime();
  const end = new Date(`${to}T12:00:00Z`).getTime();
  const days = [];
  for (let t = start; t <= end; t += DAY) {
    const date = new Date(t).toISOString().slice(0, 10);
    days.push({ date, label: formatDateShort(t), total: 0, completed: 0, cancelled: 0 });
  }
  const idx = Object.fromEntries(days.map((d, i) => [d.date, i]));
  db.bookings.forEach((b) => {
    if (driverId && b.driverId !== driverId) return;
    if (vehicleId && b.vehicleId !== vehicleId) return;
    const i = idx[toDateInput(b.pickupAt)];
    if (i === undefined) return;
    days[i].total += 1;
    if (b.status === 'completed') days[i].completed += 1;
    if (b.status === 'cancelled' || b.status === 'rejected') days[i].cancelled += 1;
  });
  return days;
}

export function statusCounts(bookings) {
  return bookings.reduce((m, b) => ({ ...m, [b.status]: (m[b.status] || 0) + 1 }), {});
}

/** Per-driver punctuality: counts of early / on time / delayed / not recorded for completed or arrived trips. */
export function driverPunctuality(db, bookings) {
  const grace = db.settings.gracePeriodMinutes;
  return db.employees
    .filter((e) => e.role === 'driver')
    .map((d) => {
      const trips = bookings.filter((b) => b.driverId === d.id && (b.arrivedAt || b.gpsArrivalAt || b.status === 'completed'));
      const c = { early: 0, on_time: 0, delayed: 0, not_recorded: 0 };
      trips.forEach((b) => { const p = punctuality(b, grace).key; if (c[p] !== undefined) c[p] += 1; });
      const measured = c.early + c.on_time + c.delayed;
      const ratings = db.ratings.filter((r) => r.driverId === d.id && bookings.some((b) => b.id === r.bookingId));
      return {
        driver: d, trips: trips.length, ...c,
        onTimeRate: measured ? Math.round(((c.early + c.on_time) / measured) * 100) : null,
        avgRating: ratings.length ? +(ratings.reduce((s, r) => s + r.score, 0) / ratings.length).toFixed(1) : null,
        ratingCount: ratings.length,
        smallSample: measured < 5,
      };
    });
}

/** Vehicle utilisation: trips and booked hours in range. */
export function vehicleUtilisation(db, bookings) {
  return db.vehicles.map((v) => {
    const trips = bookings.filter((b) => b.vehicleId === v.id && !['cancelled', 'rejected'].includes(b.status));
    const hours = trips.reduce((s, b) => s + (b.type === 'hourly' && b.hours ? b.hours : b.type === 'return' && b.returnAt ? 2.5 : 1.25), 0);
    return { vehicle: v, trips: trips.length, hours: +hours.toFixed(1) };
  });
}

export function ratingSummary(ratings) {
  const dist = [1, 2, 3, 4, 5].map((s) => ({ score: s, count: ratings.filter((r) => r.score === s).length }));
  const avg = ratings.length ? +(ratings.reduce((s, r) => s + r.score, 0) / ratings.length).toFixed(2) : null;
  return { count: ratings.length, avg, dist, flagged: ratings.filter((r) => r.flagged).length };
}

export function ticketSummary(tickets) {
  const byCategory = tickets.reduce((m, t) => ({ ...m, [t.category]: (m[t.category] || 0) + 1 }), {});
  return {
    total: tickets.length,
    open: tickets.filter((t) => OPEN_TICKET_STATUSES.includes(t.status)).length,
    resolved: tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length,
    escalated: tickets.filter((t) => t.escalated).length,
    byCategory,
  };
}

// ---------------------------------------------------------------- CSV export
const esc = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCSV(rows, columns) {
  const head = columns.map((c) => esc(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => esc(typeof c.value === 'function' ? c.value(r) : r[c.value])).join(',')).join('\n');
  return `# Rentel Rexx — PROTOTYPE DEMO DATA (not real company records)\n${head}\n${body}`;
}
export function downloadCSV(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
