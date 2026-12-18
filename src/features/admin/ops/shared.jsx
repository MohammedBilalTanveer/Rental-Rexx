// Helpers shared by the admin fleet / GPS / reports / settings / system screens.
import { Badge } from '../../../components/ui';
import { vehicleImage, vehicleName } from '../../../services/fleet';
import { toCSV, downloadCSV } from '../../../services/reports';
import { FALLBACK_VEHICLE_IMAGE } from '../../../assets/media';
import { PLACES } from '../../../data/seed';
import { OPEN_BOOKING_STATUSES } from '../../../data/constants';
import { isToday, toDateInput } from '../../../utils/time';

export const DAY_MS = 86400000;

/** <img> for a vehicle that swaps to the neutral fallback if the photo fails to load. */
export function VehicleImg({ vehicle, w = 800, alt, className, ...rest }) {
  return (
    <img
      src={vehicleImage(vehicle, w)}
      alt={alt ?? `${vehicleName(vehicle)} (${vehicle?.registration || 'vehicle'})`}
      loading="lazy"
      className={className}
      onError={(e) => {
        if (e.currentTarget.dataset.fallback) return;
        e.currentTarget.dataset.fallback = '1';
        e.currentTarget.src = FALLBACK_VEHICLE_IMAGE;
      }}
      {...rest}
    />
  );
}

/** Document expiry state: 'expired' | 'soon' (≤30 days) | 'ok' | 'none'. */
export function docState(expiresOn, now = Date.now()) {
  if (!expiresOn) return { key: 'none', days: null };
  const t = new Date(expiresOn).getTime();
  if (Number.isNaN(t)) return { key: 'none', days: null };
  const days = Math.floor((t - now) / DAY_MS);
  if (t < now) return { key: 'expired', days };
  if (days <= 30) return { key: 'soon', days };
  return { key: 'ok', days };
}

export function DocExpiryBadge({ expiresOn, now }) {
  const s = docState(expiresOn, now);
  if (s.key === 'none') return <Badge tone="neutral">No expiry set</Badge>;
  if (s.key === 'expired') return <Badge tone="danger">Expired</Badge>;
  if (s.key === 'soon') return <Badge tone="warn">{s.days <= 0 ? 'Expires today' : `Expires in ${s.days} day${s.days === 1 ? '' : 's'}`}</Badge>;
  return <Badge tone="ok">Valid</Badge>;
}

export function docAlerts(v, now) {
  const out = { expired: 0, soon: 0 };
  (v?.documents || []).forEach((d) => {
    const k = docState(d.expiresOn, now).key;
    if (k === 'expired') out.expired += 1;
    if (k === 'soon') out.soon += 1;
  });
  return out;
}

/** Short suburb name for a PLACES entry: "Lygon Street, Carlton VIC 3053" → "Carlton". */
export const placeShort = (p) => {
  const last = p.label.split(',').slice(-1)[0].replace(/VIC\s*\d+/i, '').trim();
  return last || p.label;
};

/** Nearest sample place to a coordinate, with rough distance in km. */
export function nearestPlace(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  let best = null;
  Object.entries(PLACES).forEach(([key, p]) => {
    const dy = (p.lat - lat) * 111;
    const dx = (p.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180);
    const km = Math.sqrt(dx * dx + dy * dy);
    if (!best || km < best.km) best = { key, place: p, km };
  });
  return best;
}
export const nearestLabel = (lat, lng) => {
  const n = nearestPlace(lat, lng);
  if (!n) return '—';
  return n.km < 0.4 ? `At ${n.place.label}` : `~${n.km.toFixed(1)} km from ${n.place.label}`;
};

/**
 * Driver currently associated with a vehicle: today's open booking using it (in-progress first, then the
 * next pickup), otherwise the driver whose default vehicle it is.
 */
export function currentDriverFor(db, vehicleId, now = Date.now()) {
  const todays = db.bookings
    .filter((b) => b.vehicleId === vehicleId && b.driverId && OPEN_BOOKING_STATUSES.includes(b.status) && isToday(b.pickupAt, now))
    .sort((a, b) => {
      if (a.status === 'in_progress' && b.status !== 'in_progress') return -1;
      if (b.status === 'in_progress' && a.status !== 'in_progress') return 1;
      return a.pickupAt.localeCompare(b.pickupAt);
    });
  if (todays.length) {
    const d = db.employees.find((e) => e.id === todays[0].driverId);
    if (d) return { driver: d, source: 'booking', booking: todays[0] };
  }
  const d = db.employees.find((e) => e.role === 'driver' && e.vehicleId === vehicleId);
  return d ? { driver: d, source: 'default', booking: null } : null;
}

/** Export rows to a CSV named rentel-rexx-<name>-<date>.csv (prototype header added by toCSV). */
export function exportCsv(name, rows, columns) {
  downloadCSV(`rentel-rexx-${name}-${toDateInput()}.csv`, toCSV(rows, columns));
}

export const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);

/** Simple slug for new ids. */
export const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
