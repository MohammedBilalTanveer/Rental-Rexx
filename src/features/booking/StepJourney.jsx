import { Plus, Trash2, PlaneLanding, PlaneTakeoff, Info } from 'lucide-react';
import { Button, Field, Input, Select, Textarea } from '../../components/ui';
import { toDateInput } from '../../utils/time';
import { AddressField, ChoiceGroup } from './controls';
import { ADDRESS_SUGGESTIONS, MAX_STOPS, fieldId, newStop, syncAirportAddresses } from './bookingModel';

export default function StepJourney({ form, errors, update, patch, settings }) {
  const types = settings.bookingTypes.filter((t) => t.enabled);
  const current = types.find((t) => t.id === form.type);
  const today = toDateInput();
  const limits = settings.hourlyLimits || { min: 1, max: 12 };
  const airport = settings.airports?.find((a) => a.id === form.airportId);
  const isAirport = form.type === 'airport';
  const isHourly = form.type === 'hourly';
  const isReturn = form.type === 'return';
  const arriving = form.airportDirection === 'pickup';

  // Airport changes keep the pickup / drop-off address in sync.
  const airportPatch = (changes, clear) => patch((f) => syncAirportAddresses(settings, { ...f, ...changes }), clear);
  const setType = (type) => {
    if (type === 'airport') {
      const a = settings.airports?.find((x) => x.id === form.airportId) || settings.airports?.[0];
      const terminal = form.terminal || (a?.terminals?.length === 1 ? a.terminals[0] : '');
      airportPatch({ type, airportId: a?.id || '', terminal }, ['type']);
    } else patch((f) => ({ ...f, type }), ['type']);
  };
  const setAirport = (airportId) => {
    const a = settings.airports.find((x) => x.id === airportId);
    airportPatch({ airportId, terminal: a?.terminals?.length === 1 ? a.terminals[0] : '' }, ['airport', 'terminal']);
  };

  const setStop = (id, address) => patch((f) => ({ ...f, stops: f.stops.map((s) => (s.id === id ? { ...s, address } : s)) }));
  const addStop = () => {
    const s = newStop();
    patch((f) => ({ ...f, stops: [...f.stops, s] }));
    setTimeout(() => document.getElementById(`bk-stop-${s.id}`)?.focus());
  };
  const removeStop = (id, index) => {
    patch((f) => ({ ...f, stops: f.stops.filter((s) => s.id !== id) }));
    setTimeout(() => {
      const remaining = document.querySelectorAll('[data-stop-input]');
      (remaining[Math.min(index, remaining.length - 1)] || document.getElementById('bk-add-stop'))?.focus();
    });
  };

  return (
    <div className="bk-step-body">
      <ChoiceGroup
        idBase={fieldId('type')}
        legend="Booking type"
        name="bk-type"
        required
        value={form.type}
        onChange={setType}
        error={errors.type}
        options={types.map((t) => ({ value: t.id, label: t.label }))}
      >
        {current?.description && <p className="bk-type-desc">{current.description}</p>}
        {!settings.bookingTypesConfirmed && (
          <p className="bk-pending"><Info aria-hidden="true" /> Booking options are pending confirmation by Rentel Rexx.</p>
        )}
      </ChoiceGroup>

      {isAirport && (
        <div className="bk-subsection">
          <h3 className="bk-subhead">Airport details</h3>
          <ChoiceGroup
            idBase="bk-airportDirection"
            legend="Direction"
            name="bk-dir"
            value={form.airportDirection}
            onChange={(v) => airportPatch({ airportDirection: v }, ['flightNumber', 'pickupAddress', 'dropoffAddress'])}
            options={[
              { value: 'pickup', label: 'Arriving — pick me up', icon: PlaneLanding },
              { value: 'dropoff', label: 'Departing — drop me off', icon: PlaneTakeoff },
            ]}
          />
          <div className="form-grid">
            <Field label="Airport" required error={errors.airport} id={fieldId('airport')}>
              <Select value={form.airportId} onChange={(e) => setAirport(e.target.value)} placeholder="Choose airport" options={(settings.airports || []).map((a) => ({ value: a.id, label: a.label }))} />
            </Field>
            <Field label="Terminal" required error={errors.terminal} id={fieldId('terminal')}>
              <Select value={form.terminal} onChange={(e) => airportPatch({ terminal: e.target.value }, ['terminal'])} placeholder="Choose terminal" options={(airport?.terminals || []).map((t) => ({ value: t, label: t }))} disabled={!airport} />
            </Field>
            <Field
              label="Flight number"
              required={arriving}
              optional={!arriving}
              error={errors.flightNumber}
              id={fieldId('flightNumber')}
              hint={arriving ? 'Helps the team plan around your arrival, e.g. QF 401.' : 'e.g. VA 812 — helps the team plan your drop-off time.'}
            >
              <Input value={form.flightNumber} onChange={(e) => update('flightNumber', e.target.value)} autoCapitalize="characters" placeholder="QF 401" maxLength={8} />
            </Field>
          </div>
        </div>
      )}

      <div className="bk-route">
        <Field
          label={isAirport && arriving ? 'Pickup (airport)' : 'Pickup address'}
          required
          error={errors.pickupAddress}
          id={fieldId('pickupAddress')}
          hint="Address lookup simulated — start typing a Melbourne street or suburb."
        >
          <AddressField value={form.pickupAddress} onChange={(v) => update('pickupAddress', v)} suggestions={ADDRESS_SUGGESTIONS} placeholder="Street address, venue or hotel" />
        </Field>

        {settings.extras?.stops && (
          <div className="bk-stops">
            {form.stops.map((s, i) => (
              <div className="bk-stop" key={s.id}>
                <Field label={`Additional stop ${i + 1}`} optional id={`bk-stop-${s.id}`}>
                  <AddressField value={s.address} onChange={(v) => setStop(s.id, v)} suggestions={ADDRESS_SUGGESTIONS} placeholder="Stop address" data-stop-input="" />
                </Field>
                <Button variant="ghost" icon={Trash2} className="bk-stop-remove" onClick={() => removeStop(s.id, i)} aria-label={`Remove stop ${i + 1}`} />
              </div>
            ))}
            {form.stops.length < MAX_STOPS ? (
              <Button variant="ghost" size="sm" icon={Plus} onClick={addStop} id="bk-add-stop" className="bk-add-stop">
                Add a stop <span className="muted">({form.stops.length}/{MAX_STOPS})</span>
              </Button>
            ) : (
              <p className="xs muted">Maximum of {MAX_STOPS} stops. Add further stops in special instructions.</p>
            )}
          </div>
        )}

        {!isHourly && (
          <Field
            label={isAirport && !arriving ? 'Drop-off (airport)' : 'Drop-off address'}
            required
            error={errors.dropoffAddress}
            id={fieldId('dropoffAddress')}
          >
            <AddressField value={form.dropoffAddress} onChange={(v) => update('dropoffAddress', v)} suggestions={ADDRESS_SUGGESTIONS} placeholder="Destination address" />
          </Field>
        )}
      </div>

      <div className="form-grid">
        <Field label="Pickup date" required error={errors.pickupDate} id={fieldId('pickupDate')} hint={`Melbourne time. Please allow at least ${settings.minimumNoticeHours || 0} hours' notice.`}>
          <Input type="date" min={today} value={form.pickupDate} onChange={(e) => update('pickupDate', e.target.value, ['pickupTime'])} />
        </Field>
        <Field label="Pickup time" required error={errors.pickupTime} id={fieldId('pickupTime')} hint="Melbourne time (AEST/AEDT)">
          <Input type="time" value={form.pickupTime} onChange={(e) => update('pickupTime', e.target.value, ['pickupDate'])} />
        </Field>

        {isReturn && (
          <>
            <Field label="Return date" required error={errors.returnDate} id={fieldId('returnDate')}>
              <Input type="date" min={form.pickupDate || today} value={form.returnDate} onChange={(e) => update('returnDate', e.target.value, ['returnTime'])} />
            </Field>
            <Field label="Return time" required error={errors.returnTime} id={fieldId('returnTime')} hint="Melbourne time">
              <Input type="time" value={form.returnTime} onChange={(e) => update('returnTime', e.target.value, ['returnDate'])} />
            </Field>
          </>
        )}

        {isHourly && (
          <Field
            label="Hours required"
            required
            error={errors.hours}
            id={fieldId('hours')}
            hint={`Between ${limits.min} and ${limits.max} hours${limits.confirmed ? '' : ' — limits pending confirmation by Rentel Rexx'}.`}
          >
            <Input type="number" inputMode="numeric" min={limits.min} max={limits.max} step={1} value={form.hours} onChange={(e) => update('hours', e.target.value)} />
          </Field>
        )}
      </div>

      <Field label="Pickup instructions" optional id="bk-pickupInstructions" hint="Gate codes, building entrance, meeting point or name sign details.">
        <Textarea rows={3} value={form.pickupInstructions} onChange={(e) => update('pickupInstructions', e.target.value)} maxLength={500} />
      </Field>
    </div>
  );
}
