import { useState } from 'react';
import { CalendarClock, ChevronDown, MapPin, Navigation, Users, Briefcase, Car, Receipt, CircleDot } from 'lucide-react';
import { categoryLabel, vehicleImage, vehicleName } from '../../services/fleet';
import { FALLBACK_VEHICLE_IMAGE } from '../../assets/media';
import { formatDate, formatTime, formatDateTime } from '../../utils/time';
import { toPayload } from './bookingModel';

/** Live booking summary: sticky panel on desktop, collapsible card on mobile. */
export default function BookingSummary({ db, form, settings, vehicles }) {
  const [open, setOpen] = useState(false);
  const p = toPayload(form, settings);
  const type = settings.bookingTypes.find((t) => t.id === form.type);
  const vehicle = vehicles.find((v) => v.id === form.requestedVehicleId);
  const pending = <span className="bk-sum-pending">Not yet entered</span>;
  const when = p.pickupAt ? `${formatDate(p.pickupAt)} · ${formatTime(p.pickupAt)}` : null;

  return (
    <aside className={`bk-summary ${open ? 'is-open' : ''}`} aria-labelledby="bk-sum-title">
      <button type="button" className="bk-summary-toggle" aria-expanded={open} aria-controls="bk-sum-body" onClick={() => setOpen((o) => !o)}>
        <span>
          <span className="bk-summary-toggle-title">Your trip summary</span>
          <span className="bk-summary-toggle-sub">{type?.label}{when ? ` · ${when}` : ''}</span>
        </span>
        <ChevronDown aria-hidden="true" />
      </button>
      <div className="bk-summary-body" id="bk-sum-body">
        <h2 id="bk-sum-title" className="bk-summary-title">Trip summary</h2>
        {vehicle && (
          <img
            className="bk-summary-img"
            src={vehicleImage(vehicle, 600)}
            alt={`${vehicleName(vehicle)} — sample photo`}
            loading="lazy"
            onError={(e) => { if (e.currentTarget.src !== FALLBACK_VEHICLE_IMAGE) e.currentTarget.src = FALLBACK_VEHICLE_IMAGE; }}
          />
        )}
        <p className="bk-summary-type">{type?.label || '—'}</p>
        <ul className="bk-sum-list">
          <li>
            <CalendarClock aria-hidden="true" />
            <div>
              <span className="bk-sum-label">Pickup</span>
              {when ? <>{when} <span className="xs muted">Melbourne</span></> : pending}
              {form.type === 'return' && p.returnAt && <div className="small">Return {formatDateTime(p.returnAt)}</div>}
              {form.type === 'hourly' && p.hours ? <div className="small">{p.hours} hours hire</div> : null}
            </div>
          </li>
          <li className="bk-sum-route">
            <MapPin aria-hidden="true" />
            <div>
              <span className="bk-sum-label">From</span>
              {p.pickup.address || pending}
            </div>
          </li>
          {p.stops.map((s, i) => (
            <li key={i} className="bk-sum-route">
              <CircleDot aria-hidden="true" />
              <div><span className="bk-sum-label">Stop {i + 1}</span>{s}</div>
            </li>
          ))}
          <li>
            <Navigation aria-hidden="true" />
            <div>
              <span className="bk-sum-label">To</span>
              {form.type === 'hourly' ? 'As directed during hire' : p.dropoff.address || pending}
            </div>
          </li>
          <li>
            <Car aria-hidden="true" />
            <div>
              <span className="bk-sum-label">Vehicle</span>
              {vehicle ? vehicleName(vehicle) : form.vehicleCategory ? `Any ${categoryLabel(db, form.vehicleCategory)}` : pending}
            </div>
          </li>
          <li>
            <Users aria-hidden="true" />
            <div className="bk-sum-inline">
              <span>{p.passengers} {p.passengers === 1 ? 'passenger' : 'passengers'}</span>
              <span><Briefcase aria-hidden="true" /> {p.luggage.standard + p.luggage.large} {p.luggage.standard + p.luggage.large === 1 ? 'bag' : 'bags'}</span>
            </div>
          </li>
        </ul>
        <div className="bk-sum-fare">
          <Receipt aria-hidden="true" />
          <div>
            <strong>Fare to be confirmed by Rentel Rexx</strong>
            <span>No payment is taken online.</span>
          </div>
        </div>
        <p className="bk-sum-draft">Your entries are saved in this browser tab until you submit.</p>
      </div>
    </aside>
  );
}
