// Date/time helpers. Rentel Rexx operates in Melbourne, so every time is shown and entered
// in Australia/Melbourne regardless of the viewer's device timezone.

export const TZ = 'Australia/Melbourne';

const partsFmt = new Intl.DateTimeFormat('en-AU', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

/** Melbourne wall-clock parts for an instant. */
export function melParts(input) {
  const d = input instanceof Date ? input : new Date(input);
  const p = Object.fromEntries(partsFmt.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute, s: +p.second };
}

/** Offset (minutes) of Melbourne from UTC at the given instant. */
function offsetAt(ts) {
  const p = melParts(ts);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return Math.round((asUtc - Math.floor(ts / 1000) * 1000) / 60000);
}

/** Convert a Melbourne wall-clock time to a UTC timestamp (ms). */
export function melToTs(y, m, d, h = 0, min = 0) {
  const guess = Date.UTC(y, m - 1, d, h, min);
  const off1 = offsetAt(guess - 0);
  let ts = guess - off1 * 60000;
  const off2 = offsetAt(ts);
  if (off2 !== off1) ts = guess - off2 * 60000;
  return ts;
}

/** Melbourne wall time `dayOffset` days from `base`, at h:min. */
export function melAt(base, dayOffset, h, min = 0) {
  const p = melParts(base);
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + dayOffset));
  return melToTs(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), h, min);
}

/** Build an ISO string from <input type="date"> + <input type="time"> values interpreted in Melbourne. */
export function fromInputs(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, min] = timeStr.split(':').map(Number);
  if ([y, m, d, h, min].some((n) => Number.isNaN(n))) return null;
  return new Date(melToTs(y, m, d, h, min)).toISOString();
}

const pad = (n) => String(n).padStart(2, '0');
/** YYYY-MM-DD for <input type="date"> in Melbourne. */
export function toDateInput(input = Date.now()) {
  const p = melParts(input);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}
/** HH:MM for <input type="time"> in Melbourne. */
export function toTimeInput(input = Date.now()) {
  const p = melParts(input);
  return `${pad(p.h)}:${pad(p.min)}`;
}

const fmt = (opts) => new Intl.DateTimeFormat('en-AU', { timeZone: TZ, ...opts });
const fDate = fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const fDateShort = fmt({ day: 'numeric', month: 'short' });
const fTime = fmt({ hour: 'numeric', minute: '2-digit', hour12: true });
const fDateTime = fmt({ weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const fLong = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const safe = (f) => (v) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '—' : f.format(d);
};
export const formatDate = safe(fDate);
export const formatDateShort = safe(fDateShort);
export const formatTime = safe(fTime);
export const formatDateTime = safe(fDateTime);
export const formatLongDate = safe(fLong);

/** "in 2 h", "15 min ago", etc. */
export function formatRelative(v, now = Date.now()) {
  if (!v) return '—';
  const diff = new Date(v).getTime() - now;
  const abs = Math.abs(diff);
  const m = Math.round(abs / 60000);
  let s;
  if (m < 1) return 'just now';
  if (m < 60) s = `${m} min`;
  else if (m < 60 * 24) s = `${Math.round(m / 60)} h`;
  else s = `${Math.round(m / 1440)} d`;
  return diff > 0 ? `in ${s}` : `${s} ago`;
}

/** True when the instant falls on today's Melbourne date. */
export function isToday(v, now = Date.now()) {
  return v && toDateInput(v) === toDateInput(now);
}
export function isSameMelDay(a, b) {
  return a && b && toDateInput(a) === toDateInput(b);
}

export const minutesBetween = (a, b) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);
