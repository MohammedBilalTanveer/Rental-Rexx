// Fleet and sample GPS (demo). Sample positions are NOT live tracking.
import { mutate, uid, nowIso, logActivity, ServiceError } from './core';
import { photoUrl, FALLBACK_VEHICLE_IMAGE } from '../assets/media';

export const vehicleImage = (v, w = 1200) => (v?.imageUrl ? v.imageUrl : v?.photoKey ? photoUrl(v.photoKey, w) : FALLBACK_VEHICLE_IMAGE);
export const vehicleName = (v) => (v ? `${v.make} ${v.model}`.replace(/\s*\(sample\)/i, '') : '—');

export const categoryLabel = (db, id) => db.settings.vehicleCategories.find((c) => c.id === id)?.label || id || '—';

/** Sample GPS status derived from last report age: <15 min reporting, <24 h stale, else offline. */
export function gpsStatus(v, now = Date.now()) {
  if (!v?.gpsDeviceId || !v.gps) return 'none';
  const age = now - new Date(v.gps.lastReportedAt).getTime();
  if (age < 15 * 60000) return 'reporting';
  if (age < 24 * 3600000) return 'stale';
  return 'offline';
}

export async function saveVehicle(data, actor) {
  return mutate((draft) => {
    const e = {};
    if (!data.registration?.trim()) e.registration = 'Enter the registration number.';
    else if (draft.vehicles.some((v) => v.id !== data.id && v.registration.toLowerCase() === data.registration.trim().toLowerCase())) e.registration = 'This registration already exists.';
    if (!data.make?.trim()) e.make = 'Enter the make.';
    if (!data.model?.trim()) e.model = 'Enter the model.';
    if (!data.category) e.category = 'Choose a category.';
    if (!(Number(data.passengers) > 0)) e.passengers = 'Enter passenger capacity.';
    if (!(Number(data.luggage) >= 0) || data.luggage === '') e.luggage = 'Enter luggage capacity.';
    if (Object.keys(e).length) throw new ServiceError('Please check the highlighted fields.', e);
    const clean = { ...data, registration: data.registration.trim().toUpperCase(), passengers: Number(data.passengers), luggage: Number(data.luggage) };
    const existing = data.id ? draft.vehicles.find((v) => v.id === data.id) : null;
    if (existing) {
      Object.assign(existing, clean);
      logActivity(draft, actor, 'vehicle.update', 'vehicle', existing.id, `Updated vehicle ${existing.registration}`);
      return existing;
    }
    const v = { id: uid('veh'), status: 'available', showOnWebsite: false, documents: [], maintenanceNotes: [], gpsDeviceId: '', gps: null, photoKey: '', imageUrl: '', description: '', year: '', ...clean };
    draft.vehicles.push(v);
    logActivity(draft, actor, 'vehicle.create', 'vehicle', v.id, `Added vehicle ${v.registration}`);
    return v;
  });
}

export async function setVehicleStatus(id, status, actor) {
  return mutate((draft) => {
    const v = draft.vehicles.find((x) => x.id === id);
    v.status = status;
    logActivity(draft, actor, 'vehicle.status', 'vehicle', id, `${v.registration} set to ${status.replace('_', ' ')}`);
    return v;
  }, 200);
}

export async function addMaintenanceNote(id, text, actor) {
  if (!text?.trim()) throw new ServiceError('Write a note first.');
  return mutate((draft) => {
    const v = draft.vehicles.find((x) => x.id === id);
    v.maintenanceNotes.unshift({ at: nowIso(), by: actor.name, text: text.trim() });
    logActivity(draft, actor, 'vehicle.note', 'vehicle', id, `Maintenance note added to ${v.registration}`);
    return v;
  }, 250);
}

export async function saveVehicleDocuments(id, documents, actor) {
  return mutate((draft) => {
    const v = draft.vehicles.find((x) => x.id === id);
    v.documents = documents.filter((d) => d.name?.trim());
    logActivity(draft, actor, 'vehicle.documents', 'vehicle', id, `Documents updated for ${v.registration}`);
    return v;
  });
}

export async function deleteVehicle(id, actor) {
  return mutate((draft) => {
    const v = draft.vehicles.find((x) => x.id === id);
    if (draft.bookings.some((b) => b.vehicleId === id && ['confirmed', 'driver_assigned', 'in_progress'].includes(b.status)))
      throw new ServiceError('This vehicle has upcoming trips. Reassign them or mark the vehicle inactive instead.');
    draft.vehicles = draft.vehicles.filter((x) => x.id !== id);
    logActivity(draft, actor, 'vehicle.delete', 'vehicle', id, `Removed vehicle ${v.registration}`);
    return true;
  });
}

/** Simulate a new sample GPS ping (for demo of the map only). */
export async function simulateGpsPing(id) {
  return mutate((draft) => {
    const v = draft.vehicles.find((x) => x.id === id);
    if (!v?.gps) return v;
    const jitter = () => (Math.random() - 0.5) * 0.01;
    const p = { at: nowIso(), lat: +(v.gps.lat + jitter()).toFixed(5), lng: +(v.gps.lng + jitter()).toFixed(5) };
    v.gps = { ...v.gps, lat: p.lat, lng: p.lng, lastReportedAt: p.at, history: [...(v.gps.history || []).slice(-9), p] };
    return v;
  }, 200);
}

export { uid };
