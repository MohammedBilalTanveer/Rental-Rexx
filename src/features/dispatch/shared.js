// Dispatch helpers (Rentel Rexx operations portal).
import { OPEN_BOOKING_STATUSES } from '../../data/constants';
import { toDateInput } from '../../utils/time';

export const ACTIVE_TRIP_STATUSES = ['en_route', 'arrived', 'picked_up', 'started'];
export const HOUR_MS = 3600000;
export const DAY_MS = 86400000;

export const isClosed = (b) => ['completed', 'cancelled', 'rejected'].includes(b.status);
export const isOpen = (b) => OPEN_BOOKING_STATUSES.includes(b.status);

/** Trip is "live": in progress or the driver has started heading out. */
export const isActiveTrip = (b) => isOpen(b) && (b.status === 'in_progress' || ACTIVE_TRIP_STATUSES.includes(b.tripStatus));

export const isTodayMel = (iso, now) => toDateInput(iso) === toDateInput(now);

/** Short route text: "Richmond → Southbank". Takes the first comma-separated part. */
export function routeSummary(b) {
  const short = (a) => (a ? a.split(',')[0].trim() : '');
  const to = b.dropoff?.address ? short(b.dropoff.address) : b.type === 'hourly' ? `Hourly · ${b.hours} h` : '—';
  return `${short(b.pickup.address)} → ${to}`;
}

/** Bookings that occupy a driver on a given Melbourne date (not cancelled/rejected). */
export const scheduledOn = (db, date) =>
  db.bookings.filter((b) => toDateInput(b.pickupAt) === date && !['cancelled', 'rejected'].includes(b.status));
