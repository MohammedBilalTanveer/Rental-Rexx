import { useState } from 'react';
import { AlertCircle, Briefcase, Check, Users, Layers, AlertTriangle } from 'lucide-react';
import { Field, Input, Textarea } from '../../components/ui';
import { categoryLabel, vehicleImage, vehicleName } from '../../services/fleet';
import { FALLBACK_VEHICLE_IMAGE } from '../../assets/media';
import { Stepper } from './controls';
import { MAX_LUGGAGE, capacityFor, fieldId } from './bookingModel';

const cx = (...c) => c.filter(Boolean).join(' ');

export default function StepVehicle({ db, form, errors, update, patch, settings, vehicles }) {
  const categories = settings.vehicleCategories.filter((c) => vehicles.some((v) => v.category === c.id));
  const [filter, setFilter] = useState(form.vehicleCategory || '');
  const shown = vehicles.filter((v) => !filter || v.category === filter);
  const cap = capacityFor(form, vehicles);
  const selected = form.requestedVehicleId ? `veh:${form.requestedVehicleId}` : form.vehicleCategory ? `any:${form.vehicleCategory}` : '';
  const selVehicle = vehicles.find((v) => v.id === form.requestedVehicleId);
  const luggageTotal = (Number(form.luggageStandard) || 0) + (Number(form.luggageLarge) || 0);
  const extras = settings.extras || {};

  const choose = (value) => {
    const [kind, id] = value.split(':');
    if (kind === 'veh') {
      const v = vehicles.find((x) => x.id === id);
      patch((f) => ({ ...f, requestedVehicleId: id, vehicleCategory: v?.category || '' }), ['vehicle', 'passengers']);
    } else {
      patch((f) => ({ ...f, requestedVehicleId: '', vehicleCategory: id }), ['vehicle', 'passengers']);
    }
  };

  const options = [
    ...(filter ? [{ value: `any:${filter}`, any: true }] : []),
    ...shown.map((v) => ({ value: `veh:${v.id}`, vehicle: v })),
  ];
  const errId = errors.vehicle ? 'bk-vehicle-err' : undefined;

  return (
    <div className="bk-step-body">
      <fieldset className="bk-fieldset">
        <legend className="label">Filter by category</legend>
        <div className="segmented bk-segmented">
          <label><input type="radio" name="bk-cat-filter" checked={!filter} onChange={() => setFilter('')} /> All categories</label>
          {categories.map((c) => (
            <label key={c.id}><input type="radio" name="bk-cat-filter" checked={filter === c.id} onChange={() => setFilter(c.id)} /> {c.label}</label>
          ))}
        </div>
      </fieldset>

      <fieldset className="bk-fieldset" aria-describedby={errId}>
        <legend className="label">Preferred vehicle<span className="req" aria-hidden="true">*</span></legend>
        {!filter && <p className="field-hint bk-legend-hint">Choose a specific vehicle, or pick a category above to request any vehicle in it.</p>}
        {selected && !options.some((o) => o.value === selected) && (
          <p className="bk-current-choice">
            Currently selected: <strong>{selVehicle ? vehicleName(selVehicle) : `Any ${categoryLabel(db, form.vehicleCategory)}`}</strong>
          </p>
        )}
        <div className="bk-vehicle-grid">
          {options.map((o, i) => {
            const checked = selected === o.value;
            const inputId = i === 0 ? fieldId('vehicle') : undefined;
            if (o.any) {
              const inCat = vehicles.filter((v) => v.category === filter);
              return (
                <label key={o.value} className={cx('bk-vehicle-card bk-vehicle-any', checked && 'is-selected')}>
                  <input type="radio" name="bk-vehicle" id={inputId} value={o.value} checked={checked} onChange={() => choose(o.value)} aria-invalid={errors.vehicle ? 'true' : undefined} />
                  <span className="bk-vehicle-any-icon"><Layers aria-hidden="true" /></span>
                  <span className="bk-vehicle-info">
                    <span className="bk-vehicle-cat">{categoryLabel(db, filter)}</span>
                    <span className="bk-vehicle-name">Any vehicle in this category</span>
                    <span className="bk-vehicle-specs">
                      <span><Users aria-hidden="true" /> Up to {Math.max(...inCat.map((v) => v.passengers))}</span>
                      <span><Briefcase aria-hidden="true" /> Up to {Math.max(...inCat.map((v) => v.luggage))} bags</span>
                    </span>
                    <span className="xs muted">Rentel Rexx assigns the best available vehicle.</span>
                  </span>
                  <span className="bk-check" aria-hidden="true"><Check /></span>
                </label>
              );
            }
            const v = o.vehicle;
            return (
              <label key={o.value} className={cx('bk-vehicle-card', checked && 'is-selected')}>
                <input type="radio" name="bk-vehicle" id={inputId} value={o.value} checked={checked} onChange={() => choose(o.value)} aria-invalid={errors.vehicle ? 'true' : undefined} />
                <span className="bk-vehicle-img">
                  <img
                    src={vehicleImage(v, 600)}
                    alt={`${vehicleName(v)} — sample photo`}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => { if (e.currentTarget.src !== FALLBACK_VEHICLE_IMAGE) e.currentTarget.src = FALLBACK_VEHICLE_IMAGE; }}
                  />
                </span>
                <span className="bk-vehicle-info">
                  <span className="bk-vehicle-cat">{categoryLabel(db, v.category)}</span>
                  <span className="bk-vehicle-name">{vehicleName(v)}</span>
                  <span className="bk-vehicle-specs">
                    <span><Users aria-hidden="true" /> {v.passengers} passengers</span>
                    <span><Briefcase aria-hidden="true" /> {v.luggage} bags</span>
                  </span>
                </span>
                <span className="bk-check" aria-hidden="true"><Check /></span>
              </label>
            );
          })}
        </div>
        {errors.vehicle && <span className="field-error" id={errId} role="alert"><AlertCircle size={13} aria-hidden="true" /> {errors.vehicle}</span>}
        <p className="xs muted mt-2">Vehicle listings and photos are samples. Final vehicle allocation is confirmed by Rentel Rexx.</p>
      </fieldset>

      <div className="bk-subsection">
        <h3 className="bk-subhead">Passengers & luggage</h3>
        <div className="form-grid bk-counts">
          <Field
            label="Passengers"
            required
            error={errors.passengers}
            id={fieldId('passengers')}
            hint={form.vehicleCategory ? `Up to ${cap.passengers} for ${selVehicle ? vehicleName(selVehicle) : 'this category'}.` : `Up to ${cap.passengers} in our largest vehicle.`}
          >
            <Stepper value={form.passengers} onChange={(v) => update('passengers', v, ['childSeatCount'])} min={1} max={Math.max(cap.passengers, 12)} unit="passengers" />
          </Field>
          <Field label="Standard bags" error={errors.luggageStandard} id={fieldId('luggageStandard')} hint="Carry-on and medium suitcases.">
            <Stepper value={form.luggageStandard} onChange={(v) => update('luggageStandard', v)} min={0} max={MAX_LUGGAGE} unit="standard bags" />
          </Field>
          <Field label="Large items" error={errors.luggageLarge} id={fieldId('luggageLarge')} hint="Large suitcases, golf bags, prams.">
            <Stepper value={form.luggageLarge} onChange={(v) => update('luggageLarge', v)} min={0} max={MAX_LUGGAGE} unit="large items" />
          </Field>
        </div>
        {form.vehicleCategory && luggageTotal > cap.luggage && (
          <p className="bk-soft-warn" role="status">
            <AlertTriangle aria-hidden="true" />
            {luggageTotal} items may exceed the listed luggage capacity ({cap.luggage}). The team will confirm, or you can choose a larger vehicle.
          </p>
        )}
      </div>

      {(extras.childSeats || extras.accessibility) && (
        <div className="bk-subsection">
          <h3 className="bk-subhead">Extra requirements</h3>
          {extras.childSeats && (
            <div className="form-grid">
              <Field label="Child seats" optional error={errors.childSeatCount} id={fieldId('childSeatCount')} hint="Availability confirmed by our team.">
                <Stepper value={form.childSeatCount} onChange={(v) => update('childSeatCount', v)} min={0} max={Math.max(0, Math.min(4, Number(form.passengers) || 0))} unit="child seats" />
              </Field>
              {Number(form.childSeatCount) > 0 && (
                <Field label="Child seat details" optional id="bk-childSeatNotes" hint="Age or weight of each child helps us choose the right seat.">
                  <Input value={form.childSeatNotes} onChange={(e) => update('childSeatNotes', e.target.value)} placeholder="e.g. 1 booster (6 yrs)" maxLength={200} />
                </Field>
              )}
            </div>
          )}
          {extras.accessibility && (
            <Field label="Accessibility requirements" optional id="bk-accessibility" hint="e.g. wheelchair (folding), assistance getting in and out, step-free pickup.">
              <Textarea rows={2} value={form.accessibility} onChange={(e) => update('accessibility', e.target.value)} maxLength={500} />
            </Field>
          )}
        </div>
      )}

      <Field label="Special instructions" optional id="bk-specialRequests" hint="Anything else the team should know — occasion, refreshments, oversized items.">
        <Textarea rows={3} value={form.specialRequests} onChange={(e) => update('specialRequests', e.target.value)} maxLength={1000} />
      </Field>
    </div>
  );
}
