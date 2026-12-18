// Booking form state, conversion to the submitBooking payload, per-step validation and draft storage.
import { validateBookingRequest } from '../../services/bookings';
import { vehicleName } from '../../services/fleet';
import { fromInputs, toDateInput } from '../../utils/time';
import { PLACES } from '../../data/seed';

export const STEP_LABELS = ['Journey', 'Vehicle & passengers', 'Your details', 'Review'];
export const MAX_STOPS = 3;
export const MAX_LUGGAGE = 20;
export const DRAFT_KEY = 'rentelrexx.bookingDraft.v1';

/** Field order per step — used to map errors to steps and focus the first invalid field. */
export const STEP_FIELDS = [
  ['type', 'airport', 'terminal', 'flightNumber', 'pickupAddress', 'dropoffAddress', 'pickupDate', 'pickupTime', 'returnDate', 'returnTime', 'hours'],
  ['vehicle', 'passengers', 'luggageStandard', 'luggageLarge', 'childSeatCount'],
  ['name', 'email', 'phone', 'privacy', 'terms'],
  [],
];
export const stepOfField = (key) => {
  const i = STEP_FIELDS.findIndex((f) => f.includes(key));
  return i === -1 ? 0 : i;
};
export const fieldId = (key) => `bk-${key}`;

export const ADDRESS_SUGGESTIONS = Object.values(PLACES).map((p) => p.label);

/** Vehicles a customer can request: shown on the website and not inactive. */
export const bookableVehicles = (db) => db.vehicles.filter((v) => v.showOnWebsite && v.status !== 'inactive');

let stopSeq = 0;
export const newStop = (address = '') => ({ id: `s${Date.now().toString(36)}${(stopSeq += 1)}`, address });

export function emptyForm(settings) {
  const types = settings.bookingTypes.filter((t) => t.enabled);
  return {
    type: types[0]?.id || 'one_way',
    pickupAddress: '',
    pickupInstructions: '',
    dropoffAddress: '',
    stops: [],
    pickupDate: '',
    pickupTime: '',
    returnDate: '',
    returnTime: '',
    hours: String(settings.hourlyLimits?.min || 2),
    airportDirection: 'pickup',
    airportId: settings.airports?.[0]?.id || '',
    terminal: '',
    flightNumber: '',
    vehicleCategory: '',
    requestedVehicleId: '',
    passengers: 1,
    luggageStandard: 1,
    luggageLarge: 0,
    childSeatCount: 0,
    childSeatNotes: '',
    accessibility: '',
    specialRequests: '',
    name: '',
    email: '',
    countryCode: '+61',
    phone: '',
    contactMethod: 'email',
    notes: '',
    privacy: false,
    terms: false,
  };
}

/** Text used to auto-fill an address from the chosen airport / terminal. */
export function airportAddress(settings, f) {
  const a = settings.airports?.find((x) => x.id === f.airportId);
  if (!a) return '';
  return f.terminal ? `${a.label} — ${f.terminal}` : a.label;
}
const looksLikeAirport = (settings, s) =>
  !!s && (settings.airports || []).some((a) => s.startsWith(a.label)) || s === PLACES.airport.label;

/** Keep pickup / drop-off in step with the airport direction, without overwriting typed addresses. */
export function syncAirportAddresses(settings, f) {
  if (f.type !== 'airport') return f;
  const addr = airportAddress(settings, f);
  const next = { ...f };
  if (f.airportDirection === 'pickup') {
    if (!next.pickupAddress || looksLikeAirport(settings, next.pickupAddress)) next.pickupAddress = addr;
    if (looksLikeAirport(settings, next.dropoffAddress)) next.dropoffAddress = '';
  } else {
    if (!next.dropoffAddress || looksLikeAirport(settings, next.dropoffAddress)) next.dropoffAddress = addr;
    if (looksLikeAirport(settings, next.pickupAddress)) next.pickupAddress = '';
  }
  return next;
}

/** Form state → the object submitBooking() expects. */
export function toPayload(f, settings) {
  const extras = settings.extras || {};
  return {
    type: f.type,
    pickup: { address: f.pickupAddress.trim(), instructions: f.pickupInstructions.trim() },
    dropoff: { address: f.type === 'hourly' ? '' : f.dropoffAddress.trim() },
    stops: extras.stops ? f.stops.map((s) => s.address.trim()).filter(Boolean) : [],
    pickupAt: fromInputs(f.pickupDate, f.pickupTime),
    returnAt: f.type === 'return' ? fromInputs(f.returnDate, f.returnTime) : null,
    hours: f.type === 'hourly' ? Number(f.hours) : null,
    airport: {
      direction: f.type === 'airport' ? f.airportDirection : '',
      airportId: f.type === 'airport' ? f.airportId : '',
      terminal: f.type === 'airport' ? f.terminal : '',
      flightNumber: f.type === 'airport' ? f.flightNumber.trim().toUpperCase() : '',
    },
    vehicleCategory: f.vehicleCategory,
    requestedVehicleId: f.requestedVehicleId || null,
    passengers: Number(f.passengers) || 1,
    luggage: { standard: Number(f.luggageStandard) || 0, large: Number(f.luggageLarge) || 0 },
    childSeats: extras.childSeats
      ? { count: Number(f.childSeatCount) || 0, notes: Number(f.childSeatCount) > 0 ? f.childSeatNotes.trim() : '' }
      : { count: 0, notes: '' },
    accessibility: extras.accessibility ? f.accessibility.trim() : '',
    specialRequests: f.specialRequests.trim(),
    notes: f.notes.trim(),
    customer: {
      name: f.name.trim(),
      email: f.email.trim(),
      countryCode: f.countryCode,
      phone: f.phone.trim(),
      contactMethod: extras.preferredContact ? f.contactMethod : 'email',
    },
  };
}

/** Maximum passenger / luggage capacity for the current vehicle choice. */
export function capacityFor(f, vehicles) {
  const v = vehicles.find((x) => x.id === f.requestedVehicleId);
  if (v) return { passengers: v.passengers, luggage: v.luggage, source: vehicleName(v) };
  const inCat = f.vehicleCategory ? vehicles.filter((x) => x.category === f.vehicleCategory) : [];
  const pool = inCat.length ? inCat : vehicles;
  return {
    passengers: Math.max(1, ...pool.map((x) => x.passengers)),
    luggage: Math.max(0, ...pool.map((x) => x.luggage)),
    source: inCat.length ? 'category' : 'fleet',
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isInt = (n) => Number.isInteger(Number(n)) && String(n).trim() !== '';

export function validateStep(step, f, { settings, vehicles, now = Date.now() }) {
  const e = {};
  if (step === 0) {
    const svc = validateBookingRequest(toPayload(f, settings), settings, now);
    Object.assign(e, svc);
    // Point date/time errors at the specific missing input.
    if (e.pickupDate && f.pickupDate && !f.pickupTime) { e.pickupTime = 'Choose a pickup time.'; delete e.pickupDate; }
    if (e.returnDate && f.returnDate && !f.returnTime) { e.returnTime = 'Choose a return time.'; delete e.returnDate; }
    if (f.type === 'hourly' && !e.hours && !isInt(f.hours)) e.hours = 'Enter whole hours.';
  }
  if (step === 1) {
    if (!f.vehicleCategory) e.vehicle = 'Choose a vehicle, or any vehicle in a category.';
    const cap = capacityFor(f, vehicles);
    const pax = Number(f.passengers);
    if (!isInt(f.passengers) || pax < 1) e.passengers = 'Enter at least 1 passenger.';
    else if (pax > cap.passengers) {
      e.passengers = cap.source === 'category' || cap.source === 'fleet'
        ? `Vehicles in this choice seat up to ${cap.passengers} passengers. Choose a larger category, or contact us about multiple vehicles.`
        : `${cap.source} seats up to ${cap.passengers} passengers. Choose a larger vehicle or category.`;
    }
    ['luggageStandard', 'luggageLarge'].forEach((k) => {
      const n = Number(f[k]);
      if (!isInt(f[k]) || n < 0) e[k] = 'Enter 0 or more.';
      else if (n > MAX_LUGGAGE) e[k] = `For more than ${MAX_LUGGAGE} items, add details in special instructions.`;
    });
    if (settings.extras?.childSeats) {
      const c = Number(f.childSeatCount);
      if (!isInt(f.childSeatCount) || c < 0) e.childSeatCount = 'Enter 0 or more.';
      else if (c > pax) e.childSeatCount = 'Child seats cannot exceed the number of passengers.';
    }
  }
  if (step === 2) {
    if (!f.name.trim()) e.name = 'Enter your full name.';
    else if (f.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!f.email.trim()) e.email = 'Enter your email address.';
    else if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address, e.g. name@example.com.';
    const digits = f.phone.replace(/\D/g, '');
    if (!f.phone.trim()) e.phone = 'Enter a mobile number so the team can reach you.';
    else if (!/^[0-9()\-.\s]+$/.test(f.phone.trim()) || digits.length < 6 || digits.length > 15) e.phone = 'Enter a valid mobile number (digits and spaces only).';
    if (!f.privacy) e.privacy = 'Please confirm you have read the privacy notice.';
    if (!f.terms) e.terms = 'Please acknowledge the booking terms.';
  }
  return e;
}

export const validateAll = (f, ctx) => ({ ...validateStep(0, f, ctx), ...validateStep(1, f, ctx), ...validateStep(2, f, ctx) });

/** First invalid field (in display order) for a set of errors. */
export function firstErrorKey(errors) {
  for (const keys of STEP_FIELDS) {
    const k = keys.find((x) => errors[x]);
    if (k) return k;
  }
  return Object.keys(errors)[0] || null;
}

// ------------------------------------------------------------------ draft persistence (sessionStorage)
export function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function saveDraft(data) {
  try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch { /* storage unavailable */ }
}
export function clearDraft() {
  try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ }
}

/** Build the initial form: draft → query params (?type, ?vehicle, ?date) → signed-in customer prefill. */
export function initialState({ settings, vehicles, params, user }) {
  const base = emptyForm(settings);
  const draft = loadDraft();
  let form = draft?.form ? { ...base, ...draft.form, stops: (draft.form.stops || []).map((s) => (typeof s === 'string' ? newStop(s) : s)) } : base;
  let step = Number.isInteger(draft?.step) ? Math.min(Math.max(draft.step, 0), 3) : 0;
  let maxStep = Number.isInteger(draft?.maxStep) ? Math.max(draft.maxStep, step) : step;
  const enabled = settings.bookingTypes.filter((t) => t.enabled).map((t) => t.id);
  if (!enabled.includes(form.type)) form.type = enabled[0] || 'one_way';

  const qType = params.get('type');
  const qVehicle = params.get('vehicle');
  const qDate = params.get('date');
  let fromQuery = false;
  if (qType && enabled.includes(qType)) { form.type = qType; fromQuery = true; }
  if (qVehicle) {
    const v = vehicles.find((x) => x.id === qVehicle);
    if (v) { form.requestedVehicleId = v.id; form.vehicleCategory = v.category; fromQuery = true; }
  }
  if (qDate && /^\d{4}-\d{2}-\d{2}$/.test(qDate) && qDate >= toDateInput()) { form.pickupDate = qDate; fromQuery = true; }
  if (fromQuery) step = 0;

  if (user?.role === 'customer' && !form.name && !form.email) {
    form = {
      ...form,
      name: user.name || '',
      email: user.email || '',
      countryCode: user.countryCode || form.countryCode,
      phone: user.phone || '',
      contactMethod: user.contactMethod || form.contactMethod,
    };
  }
  form = syncAirportAddresses(settings, form);
  return { form, step, maxStep };
}
