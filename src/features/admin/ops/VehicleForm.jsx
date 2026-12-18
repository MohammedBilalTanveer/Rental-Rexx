// Add / edit vehicle dialog (shared by the fleet list and vehicle detail screens).
import { useState } from 'react';
import { Button, Field, Input, Select, Textarea, Checkbox, Modal, Notice, useToast } from '../../../components/ui';
import { useAction, useCurrentUser, useDB } from '../../../hooks/useData';
import { saveVehicle } from '../../../services/fleet';
import { actorOf } from '../../../services/core';
import { PHOTOS, photoUrl, FALLBACK_VEHICLE_IMAGE } from '../../../assets/media';
import { VEHICLE_STATUS_META } from '../../../data/constants';

// Vehicle-looking photos first in the picker.
const VEHICLE_PHOTO_KEYS = ['sedanMercedes', 'sedanNight', 'sedanAudi', 'suvRangeRover', 'suvNight', 'van', 'electric'];
const PHOTO_KEYS = [...VEHICLE_PHOTO_KEYS.filter((k) => PHOTOS[k]), ...Object.keys(PHOTOS).filter((k) => !VEHICLE_PHOTO_KEYS.includes(k))];

const blank = (db) => ({
  registration: '', make: '', model: '', year: '', category: db.settings.vehicleCategories[0]?.id || '',
  passengers: 3, luggage: 2, description: '', photoKey: '', imageUrl: '', status: 'available', showOnWebsite: false, gpsDeviceId: '',
});

const isUrl = (s) => /^https?:\/\/\S+$/i.test(s.trim());

/** <VehicleForm open vehicle={v|null} onClose onSaved(v) /> — mount conditionally so it re-initialises. */
export default function VehicleForm({ open, vehicle, onClose, onSaved }) {
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const [form, setForm] = useState(() => (vehicle ? { ...blank(db), ...vehicle } : blank(db)));
  const [imgMode, setImgMode] = useState(vehicle?.imageUrl ? 'url' : 'library');
  const [localErr, setLocalErr] = useState({});
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));

  const [run, { loading, error, fieldErrors }] = useAction(
    (data) => saveVehicle(data, actorOf(user)),
    { success: vehicle ? 'Vehicle updated' : 'Vehicle added', toast, onDone: (v) => onSaved?.(v) }
  );

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (imgMode === 'url' && form.imageUrl && !isUrl(form.imageUrl)) errs.imageUrl = 'Enter a full image URL starting with https://';
    if (form.year && !/^(19|20)\d{2}$/.test(String(form.year).trim())) errs.year = 'Enter a four-digit year, or leave blank.';
    setLocalErr(errs);
    if (Object.keys(errs).length) return;
    run({
      ...form,
      year: String(form.year || '').trim(),
      gpsDeviceId: (form.gpsDeviceId || '').trim(),
      photoKey: imgMode === 'library' ? form.photoKey : '',
      imageUrl: imgMode === 'url' ? form.imageUrl.trim() : '',
    });
  };
  const fe = { ...fieldErrors, ...localErr };
  const previewSrc = imgMode === 'url' ? (isUrl(form.imageUrl || '') ? form.imageUrl.trim() : FALLBACK_VEHICLE_IMAGE) : form.photoKey ? photoUrl(form.photoKey, 600) : FALLBACK_VEHICLE_IMAGE;

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={vehicle ? `Edit ${vehicle.registration}` : 'Add vehicle'}
      description="Vehicle details are demo records stored in this browser. Do not enter specifications that Rentel Rexx has not confirmed."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="vehicle-form" loading={loading}>{vehicle ? 'Save changes' : 'Add vehicle'}</Button>
        </>
      }
    >
      <form id="vehicle-form" className="stack" onSubmit={submit} noValidate>
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="form-grid">
          <Field label="Registration" required error={fe.registration}>
            <Input value={form.registration} onChange={set('registration')} autoComplete="off" placeholder="e.g. RRX-008" style={{ textTransform: 'uppercase' }} />
          </Field>
          <Field label="Category" required error={fe.category}>
            <Select value={form.category} onChange={set('category')} placeholder="Choose a category" options={db.settings.vehicleCategories.map((c) => ({ value: c.id, label: c.label }))} />
          </Field>
          <Field label="Make" required error={fe.make}>
            <Input value={form.make} onChange={set('make')} placeholder="e.g. Mercedes-Benz" />
          </Field>
          <Field label="Model" required error={fe.model}>
            <Input value={form.model} onChange={set('model')} placeholder="e.g. E-Class" />
          </Field>
          <Field label="Year" optional error={fe.year}>
            <Input value={form.year} onChange={set('year')} inputMode="numeric" maxLength={4} placeholder="YYYY" />
          </Field>
          <Field label="Availability status">
            <Select value={form.status} onChange={set('status')} options={VEHICLE_STATUS_META} />
          </Field>
          <Field label="Passenger capacity" required error={fe.passengers}>
            <Input type="number" min={1} max={20} value={form.passengers} onChange={set('passengers')} />
          </Field>
          <Field label="Luggage capacity (bags)" required error={fe.luggage}>
            <Input type="number" min={0} max={20} value={form.luggage} onChange={set('luggage')} />
          </Field>
          <Field label="Description" optional className="full" hint="Shown on the public fleet page when the vehicle is visible on the website.">
            <Textarea rows={3} value={form.description} onChange={set('description')} />
          </Field>
        </div>

        <fieldset className="ao-fieldset">
          <legend className="label">Vehicle image</legend>
          <div className="segmented" role="radiogroup" aria-label="Image source">
            <label><input type="radio" name="imgmode" checked={imgMode === 'library'} onChange={() => setImgMode('library')} /> Photo library</label>
            <label><input type="radio" name="imgmode" checked={imgMode === 'url'} onChange={() => setImgMode('url')} /> Image URL</label>
          </div>
          <div className="ao-img-pick">
            <div className="ao-img-preview">
              <img src={previewSrc} alt="Selected vehicle image preview" onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = FALLBACK_VEHICLE_IMAGE; } }} />
            </div>
            {imgMode === 'library' ? (
              <div className="ao-photo-grid" role="radiogroup" aria-label="Photo library">
                <label className="ao-photo none">
                  <input type="radio" name="photoKey" checked={!form.photoKey} onChange={() => setForm((f) => ({ ...f, photoKey: '' }))} className="sr-only" />
                  <span className="ao-photo-none">No photo yet</span>
                </label>
                {PHOTO_KEYS.map((k) => (
                  <label key={k} className="ao-photo" title={PHOTOS[k].alt}>
                    <input type="radio" name="photoKey" checked={form.photoKey === k} onChange={() => setForm((f) => ({ ...f, photoKey: k }))} className="sr-only" />
                    <img src={photoUrl(k, 240)} alt={PHOTOS[k].alt} loading="lazy" />
                  </label>
                ))}
              </div>
            ) : (
              <Field label="Image URL" error={fe.imageUrl} hint="Use an approved Rentel Rexx photo. Leave blank to show the neutral placeholder.">
                <Input type="url" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://…" />
              </Field>
            )}
          </div>
        </fieldset>

        <div className="form-grid">
          <Field label="GPS device identifier" optional hint="Links the vehicle to the sample fleet map. Live tracking requires a GPS provider integration.">
            <Input value={form.gpsDeviceId} onChange={set('gpsDeviceId')} placeholder="e.g. GPS-DEMO-1008" autoComplete="off" />
          </Field>
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Checkbox label="Show on public website fleet page" checked={!!form.showOnWebsite} onChange={set('showOnWebsite')} />
          </div>
        </div>
      </form>
    </Modal>
  );
}
