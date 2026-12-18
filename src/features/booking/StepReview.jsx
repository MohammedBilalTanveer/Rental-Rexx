import { Pencil, Receipt } from 'lucide-react';
import { Button, KV, Notice } from '../../components/ui';
import { CONTACT_METHODS } from '../../data/constants';
import { categoryLabel, vehicleName } from '../../services/fleet';
import { formatDate, formatTime, formatDateTime } from '../../utils/time';
import { airportAddress, toPayload } from './bookingModel';

function ReviewGroup({ title, step, onEdit, items }) {
  const id = `bk-review-${step}-${title.replace(/\W+/g, '').toLowerCase()}`;
  return (
    <section className="bk-review-group" aria-labelledby={id}>
      <div className="bk-review-head">
        <h3 id={id}>{title}</h3>
        <Button variant="ghost" size="sm" icon={Pencil} onClick={() => onEdit(step)}>
          Edit<span className="sr-only"> {title.toLowerCase()}</span>
        </Button>
      </div>
      <KV items={items} />
    </section>
  );
}

export default function StepReview({ db, form, settings, vehicles, onEdit }) {
  const p = toPayload(form, settings);
  const type = settings.bookingTypes.find((t) => t.id === form.type);
  const vehicle = vehicles.find((v) => v.id === form.requestedVehicleId);
  const extras = settings.extras || {};
  const isAirport = form.type === 'airport';

  const journey = [
    ['Booking type', type?.label || form.type],
    ['Pickup', p.pickupAt ? <span key="pu">{formatDate(p.pickupAt)} · <strong>{formatTime(p.pickupAt)}</strong> <span className="muted small">(Melbourne time)</span></span> : null],
    form.type === 'return' && ['Return', p.returnAt ? `${formatDateTime(p.returnAt)} (Melbourne time)` : null],
    form.type === 'hourly' && ['Duration', `${p.hours} hours`],
    isAirport && ['Airport', `${airportAddress(settings, form)} · ${form.airportDirection === 'pickup' ? 'Arrival pickup' : 'Departure drop-off'}`],
    isAirport && ['Flight number', p.airport.flightNumber || 'Not provided'],
    ['Pickup address', p.pickup.address],
    ...p.stops.map((s, i) => [`Stop ${i + 1}`, s]),
    form.type === 'hourly' ? ['Drop-off', 'As directed during hire'] : ['Drop-off address', p.dropoff.address],
    ['Pickup instructions', p.pickup.instructions || 'None'],
  ];
  const vehicleRows = [
    ['Vehicle', vehicle ? vehicleName(vehicle) : `Any ${categoryLabel(db, form.vehicleCategory)}`],
    ['Category', categoryLabel(db, form.vehicleCategory)],
    ['Passengers', p.passengers],
    ['Luggage', `${p.luggage.standard} standard · ${p.luggage.large} large`],
    extras.childSeats && ['Child seats', p.childSeats.count ? `${p.childSeats.count}${p.childSeats.notes ? ` — ${p.childSeats.notes}` : ''}` : 'None'],
  ];
  const contact = [
    ['Name', p.customer.name],
    ['Email', p.customer.email],
    ['Mobile', `${p.customer.countryCode} ${p.customer.phone}`],
    extras.preferredContact && ['Preferred contact', CONTACT_METHODS[p.customer.contactMethod]],
  ];
  const requests = [
    extras.accessibility && ['Accessibility', p.accessibility || 'None'],
    ['Special instructions', p.specialRequests || 'None'],
    ['Additional notes', p.notes || 'None'],
  ];

  return (
    <div className="bk-step-body">
      <ReviewGroup title="Journey" step={0} onEdit={onEdit} items={journey} />
      <ReviewGroup title="Vehicle & passengers" step={1} onEdit={onEdit} items={vehicleRows} />
      <ReviewGroup title="Contact" step={2} onEdit={onEdit} items={contact} />
      <ReviewGroup title="Special requests" step={1} onEdit={onEdit} items={requests} />

      <section className="bk-fare" aria-labelledby="bk-fare-title">
        <Receipt aria-hidden="true" />
        <div>
          <h3 id="bk-fare-title">Fare to be confirmed by Rentel Rexx</h3>
          <p>
            No price is shown online. The team reviews your request and confirms the fare with you before your trip. Nothing is
            charged when you submit.
          </p>
        </div>
      </section>

      <Notice tone="gold" title="Frontend demonstration.">
        Submitting saves this request in this browser only — it is not sent to Rentel Rexx and no one will contact you.
      </Notice>
    </div>
  );
}
