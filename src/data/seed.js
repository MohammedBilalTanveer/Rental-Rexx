// Rentel Rexx demo seed data. Generated relative to "now" so the demo always looks current.
// Everything here is SAMPLE content — replace with Rentel Rexx's confirmed details before launch.

import { melAt, melParts } from '../utils/time';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Melbourne sample places used for addresses and the sample fleet map. */
export const PLACES = {
  cbd: { label: 'Collins Street, Melbourne VIC 3000', lat: -37.8152, lng: 144.9661 },
  southbank: { label: 'Southbank Promenade, Southbank VIC 3006', lat: -37.8209, lng: 144.9645 },
  docklands: { label: 'Harbour Esplanade, Docklands VIC 3008', lat: -37.8174, lng: 144.9447 },
  airport: { label: 'Melbourne Airport (MEL), Tullamarine VIC 3045', lat: -37.669, lng: 144.841 },
  stkilda: { label: 'Fitzroy Street, St Kilda VIC 3182', lat: -37.8597, lng: 144.9792 },
  richmond: { label: 'Swan Street, Richmond VIC 3121', lat: -37.8251, lng: 144.9979 },
  southyarra: { label: 'Toorak Road, South Yarra VIC 3141', lat: -37.8399, lng: 144.9927 },
  toorak: { label: 'Orrong Road, Toorak VIC 3142', lat: -37.8417, lng: 145.0136 },
  carlton: { label: 'Lygon Street, Carlton VIC 3053', lat: -37.7987, lng: 144.9671 },
  fitzroy: { label: 'Brunswick Street, Fitzroy VIC 3065', lat: -37.7984, lng: 144.9784 },
  brighton: { label: 'Church Street, Brighton VIC 3186', lat: -37.9081, lng: 144.9986 },
  hawthorn: { label: 'Glenferrie Road, Hawthorn VIC 3122', lat: -37.8219, lng: 145.0353 },
  mcg: { label: 'Melbourne Cricket Ground, Yarra Park VIC 3002', lat: -37.82, lng: 144.9834 },
  crown: { label: 'Whiteman Street, Southbank VIC 3006', lat: -37.8235, lng: 144.9581 },
  essendon: { label: 'Essendon Fields VIC 3041', lat: -37.7288, lng: 144.9017 },
  portmelb: { label: 'Station Pier, Port Melbourne VIC 3207', lat: -37.8436, lng: 144.9309 },
};

const iso = (t) => new Date(t).toISOString();

function at(base, dayOffset, hour, minute = 0) {
  return melAt(base, dayOffset, hour, minute);
}

export function buildSeed(nowInput = Date.now()) {
  const now = nowInput;
  const today = (h, m = 0) => at(now, 0, h, m);
  const day = (offset, h, m = 0) => at(now, offset, h, m);

  // ------------------------------------------------------------------ settings
  const settings = {
    company: {
      name: 'Rentel Rexx',
      phone: '+61 3 0000 0000',
      email: 'bookings@rentelrexx.example',
      address: 'Melbourne, Victoria (office address to be confirmed)',
      hours: 'Booking requests accepted online 24/7 · Office hours to be confirmed',
      serviceArea:
        'Melbourne CBD, inner and middle suburbs, and Melbourne Airport (sample coverage — final service area to be confirmed by Rentel Rexx).',
      abn: '',
      social: { instagram: '', linkedin: '', facebook: '' },
    },
    bookingTypes: [
      { id: 'one_way', label: 'One-way', description: 'A single transfer from pickup to destination.', enabled: true },
      { id: 'return', label: 'Return', description: 'Outbound and return journey booked together.', enabled: true },
      { id: 'hourly', label: 'Hourly hire', description: 'A chauffeur and vehicle at your disposal by the hour.', enabled: true },
      { id: 'airport', label: 'Airport transfer', description: 'To or from Melbourne Airport or Avalon Airport.', enabled: true },
    ],
    bookingTypesConfirmed: false,
    hourlyLimits: { min: 2, max: 12, confirmed: false },
    minimumNoticeHours: 2,
    vehicleCategories: [
      { id: 'executive_sedan', label: 'Executive Sedan' },
      { id: 'premium_suv', label: 'Premium SUV' },
      { id: 'people_mover', label: 'People Mover' },
      { id: 'electric', label: 'Electric Executive' },
    ],
    airports: [
      { id: 'MEL', label: 'Melbourne Airport (MEL)', terminals: ['T1 — Qantas Domestic', 'T2 — International', 'T3 — Virgin Australia Domestic', 'T4 — Jetstar / Rex Domestic'] },
      { id: 'AVV', label: 'Avalon Airport (AVV)', terminals: ['Main terminal'] },
    ],
    extras: { childSeats: true, accessibility: true, stops: true, preferredContact: true },
    gracePeriodMinutes: 5,
    services: [
      { id: 'airport', title: 'Airport transfers', photoKey: 'airport', summary: 'Meet-and-greet transfers between Melbourne Airport and your hotel, home or office.', body: 'Provide your flight number when booking so the operations team can plan around your arrival. Pickup arrangements, waiting time and terminal meeting points are confirmed with you before the trip.' },
      { id: 'corporate', title: 'Corporate travel', photoKey: 'chauffeur', summary: 'Discreet, punctual transport for meetings, roadshows and visiting executives.', body: 'Book single transfers or a chauffeur for the day. Rentel Rexx can coordinate multiple pickups for teams and guests — details to be confirmed per booking.' },
      { id: 'hourly', title: 'Hourly chauffeur hire', photoKey: 'interior', summary: 'A vehicle and chauffeur at your disposal for as long as you need.', body: 'Ideal for days with several appointments across Melbourne. Minimum and maximum hire periods are shown on the booking form and confirmed by our team.' },
      { id: 'events', title: 'Events & special occasions', photoKey: 'doorOpen', summary: 'Weddings, galas, dinners and celebrations, arriving in comfort.', body: 'Tell us about your event, timing and guest numbers in the booking request and the team will confirm what can be arranged.' },
    ],
    faqs: [
      { id: 'f1', q: 'How do I book a chauffeur with Rentel Rexx?', a: 'Use the Book a Ride form to submit your journey, vehicle and contact details. Our team reviews every request and confirms the details with you before the trip.' },
      { id: 'f2', q: 'Is my booking confirmed as soon as I submit the form?', a: 'No. Submitting the form sends a booking request. Rentel Rexx confirms the booking, the vehicle and your chauffeur afterwards.' },
      { id: 'f3', q: 'How much will my trip cost?', a: 'Pricing is confirmed by our team when we review your request. The website does not show an automatic fare at this stage.' },
      { id: 'f4', q: 'Can I change or cancel a booking?', a: 'Yes — contact us or raise a request from your account. Change and cancellation terms will be published once confirmed by Rentel Rexx.' },
      { id: 'f5', q: 'How much luggage can I bring?', a: 'Each vehicle lists its passenger and luggage capacity. Tell us about large or unusual items in the special requests field.' },
      { id: 'f6', q: 'Do you track flights for airport pickups?', a: 'Please include your flight number when booking an airport transfer so the team can plan your pickup. Flight monitoring arrangements will be confirmed by Rentel Rexx.' },
      { id: 'f7', q: 'Do you provide child seats?', a: 'You can request child seats on the booking form. Availability is confirmed by our team with your booking.' },
    ],
    policies: {
      booking: 'SAMPLE WORDING — Booking requests are subject to vehicle and chauffeur availability. A booking is only confirmed once Rentel Rexx contacts you. Final booking terms are to be supplied by Rentel Rexx.',
      cancellation: 'SAMPLE WORDING — Please notify Rentel Rexx as early as possible if your plans change. Cancellation and change fees, if any, are to be confirmed by Rentel Rexx.',
      privacy: 'SAMPLE WORDING — Rentel Rexx collects your contact and journey details to manage your booking request. Final privacy notice to be supplied by Rentel Rexx.',
    },
    rolePermissions: {
      customer: [],
      driver: ['trips.update'],
      dispatcher: ['bookings.view', 'bookings.assign', 'gps.view'],
      support: ['bookings.view', 'tickets.manage', 'ratings.review'],
      admin: ['bookings.view', 'bookings.manage', 'bookings.assign', 'customers.manage', 'employees.manage', 'fleet.manage', 'gps.view', 'tickets.manage', 'ratings.review', 'reports.view', 'settings.content'],
      superadmin: ['bookings.view', 'bookings.manage', 'bookings.assign', 'customers.manage', 'employees.manage', 'admins.manage', 'fleet.manage', 'gps.view', 'tickets.manage', 'ratings.review', 'reports.view', 'settings.content', 'settings.system'],
    },
    publicRegistration: true,
    pricingEnabled: false,
    maintenanceBanner: '',
  };

  // ------------------------------------------------------------------ vehicles
  const gpsTrail = (from, to, endTime, points = 5) =>
    Array.from({ length: points }, (_, i) => {
      const t = i / (points - 1);
      return {
        at: iso(endTime - (points - 1 - i) * 6 * MIN),
        lat: +(from.lat + (to.lat - from.lat) * t).toFixed(5),
        lng: +(from.lng + (to.lng - from.lng) * t).toFixed(5),
      };
    });

  const vehicles = [
    {
      id: 'veh_1', registration: 'RRX-001', make: 'Mercedes-Benz', model: 'E-Class (sample)', year: '', category: 'executive_sedan',
      passengers: 3, luggage: 2, photoKey: 'sedanMercedes', imageUrl: '',
      description: 'Sample executive sedan listing. Replace with the confirmed Rentel Rexx vehicle description.',
      status: 'assigned', showOnWebsite: true,
      documents: [{ name: 'Registration', expiresOn: iso(day(140, 0)) }, { name: 'Commercial passenger vehicle accreditation', expiresOn: iso(day(210, 0)) }, { name: 'Insurance certificate', expiresOn: iso(day(25, 0)) }],
      maintenanceNotes: [{ at: iso(day(-20, 10)), by: 'Ava Thompson', text: 'Scheduled service completed (sample record).' }],
      gpsDeviceId: 'GPS-DEMO-1001',
      gps: { status: 'reporting', lastReportedAt: iso(now - 2 * MIN), ...PLACES.southbank, history: gpsTrail(PLACES.cbd, PLACES.southbank, now - 2 * MIN) },
    },
    {
      id: 'veh_2', registration: 'RRX-002', make: 'Mercedes-Benz', model: 'S-Class (sample)', year: '', category: 'executive_sedan',
      passengers: 3, luggage: 2, photoKey: 'sedanNight', imageUrl: '',
      description: 'Sample flagship sedan listing for client review.',
      status: 'available', showOnWebsite: true,
      documents: [{ name: 'Registration', expiresOn: iso(day(90, 0)) }, { name: 'Insurance certificate', expiresOn: iso(day(180, 0)) }],
      maintenanceNotes: [],
      gpsDeviceId: 'GPS-DEMO-1002',
      gps: { status: 'reporting', lastReportedAt: iso(now - 4 * MIN), ...PLACES.docklands, history: gpsTrail(PLACES.crown, PLACES.docklands, now - 4 * MIN) },
    },
    {
      id: 'veh_3', registration: 'RRX-003', make: 'Range Rover', model: 'Sport (sample)', year: '', category: 'premium_suv',
      passengers: 4, luggage: 4, photoKey: 'suvRangeRover', imageUrl: '',
      description: 'Sample premium SUV listing with extra luggage space.',
      status: 'assigned', showOnWebsite: true,
      documents: [{ name: 'Registration', expiresOn: iso(day(12, 0)) }, { name: 'Insurance certificate', expiresOn: iso(day(200, 0)) }],
      maintenanceNotes: [{ at: iso(day(-5, 9)), by: 'Ava Thompson', text: 'Registration renewal due soon (sample reminder).' }],
      gpsDeviceId: 'GPS-DEMO-1003',
      gps: { status: 'reporting', lastReportedAt: iso(now - 1 * MIN), ...PLACES.richmond, history: gpsTrail(PLACES.hawthorn, PLACES.richmond, now - 1 * MIN) },
    },
    {
      id: 'veh_4', registration: 'RRX-004', make: 'Cadillac', model: 'Escalade (sample)', year: '', category: 'premium_suv',
      passengers: 6, luggage: 5, photoKey: 'suvNight', imageUrl: '',
      description: 'Sample full-size SUV listing for small groups.',
      status: 'available', showOnWebsite: true,
      documents: [{ name: 'Registration', expiresOn: iso(day(300, 0)) }],
      maintenanceNotes: [],
      gpsDeviceId: 'GPS-DEMO-1004',
      gps: { status: 'stale', lastReportedAt: iso(now - 48 * MIN), ...PLACES.southyarra, history: gpsTrail(PLACES.toorak, PLACES.southyarra, now - 48 * MIN) },
    },
    {
      id: 'veh_5', registration: 'RRX-005', make: 'Mercedes-Benz', model: 'V-Class (sample)', year: '', category: 'people_mover',
      passengers: 7, luggage: 6, photoKey: 'van', imageUrl: '',
      description: 'Sample people mover listing for groups and airport runs with luggage.',
      status: 'available', showOnWebsite: true,
      documents: [{ name: 'Registration', expiresOn: iso(day(75, 0)) }, { name: 'Insurance certificate', expiresOn: iso(day(-3, 0)) }],
      maintenanceNotes: [{ at: iso(day(-2, 14)), by: 'Ava Thompson', text: 'Insurance certificate expired — awaiting renewal document (sample).' }],
      gpsDeviceId: 'GPS-DEMO-1005',
      gps: { status: 'reporting', lastReportedAt: iso(now - 3 * MIN), ...PLACES.airport, history: gpsTrail(PLACES.essendon, PLACES.airport, now - 3 * MIN) },
    },
    {
      id: 'veh_6', registration: 'RRX-006', make: 'Tesla', model: 'Model S (sample)', year: '', category: 'electric',
      passengers: 3, luggage: 2, photoKey: 'electric', imageUrl: '',
      description: 'Sample electric executive vehicle listing.',
      status: 'in_service', showOnWebsite: true,
      documents: [{ name: 'Registration', expiresOn: iso(day(160, 0)) }],
      maintenanceNotes: [{ at: iso(day(-1, 16)), by: 'Ava Thompson', text: 'Tyre replacement booked — unavailable until further notice (sample).' }],
      gpsDeviceId: 'GPS-DEMO-1006',
      gps: { status: 'offline', lastReportedAt: iso(now - 26 * HOUR), ...PLACES.portmelb, history: gpsTrail(PLACES.stkilda, PLACES.portmelb, now - 26 * HOUR) },
    },
    {
      id: 'veh_7', registration: 'RRX-007', make: 'Audi', model: 'A8 (sample)', year: '', category: 'executive_sedan',
      passengers: 3, luggage: 2, photoKey: 'sedanAudi', imageUrl: '',
      description: 'Sample executive sedan listing.',
      status: 'available', showOnWebsite: false,
      documents: [{ name: 'Registration', expiresOn: iso(day(220, 0)) }],
      maintenanceNotes: [],
      gpsDeviceId: '',
      gps: null,
    },
  ];

  // ------------------------------------------------------------------ people
  const customers = [
    { id: 'cus_1', role: 'customer', name: 'Olivia Bennett', email: 'customer@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '412 345 678', contactMethod: 'email', status: 'active', verified: true, flagged: false, createdAt: iso(day(-120, 10)), company: 'Sample Co. Pty Ltd', notes: '' },
    { id: 'cus_2', role: 'customer', name: 'Daniel Okafor', email: 'daniel.okafor@example.com', password: 'Demo@1234', countryCode: '+61', phone: '423 111 902', contactMethod: 'phone', status: 'active', verified: true, flagged: false, createdAt: iso(day(-90, 15)), company: '', notes: 'Prefers phone calls (sample).' },
    { id: 'cus_3', role: 'customer', name: 'Mei Lin Chen', email: 'meilin.chen@example.com', password: 'Demo@1234', countryCode: '+65', phone: '8123 4567', contactMethod: 'email', status: 'active', verified: true, flagged: false, createdAt: iso(day(-60, 9)), company: '', notes: '' },
    { id: 'cus_4', role: 'customer', name: 'Harriet Walsh', email: 'harriet.walsh@example.com', password: 'Demo@1234', countryCode: '+61', phone: '400 778 120', contactMethod: 'sms', status: 'active', verified: true, flagged: false, createdAt: iso(day(-45, 11)), company: 'Walsh Events (sample)', notes: '' },
    { id: 'cus_5', role: 'customer', name: 'Rahul Mehta', email: 'rahul.mehta@example.com', password: 'Demo@1234', countryCode: '+61', phone: '431 908 556', contactMethod: 'email', status: 'active', verified: true, flagged: false, createdAt: iso(day(-30, 18)), company: '', notes: '' },
    { id: 'cus_6', role: 'customer', name: 'Thomas Reid', email: 'thomas.reid@example.com', password: 'Demo@1234', countryCode: '+44', phone: '7700 900123', contactMethod: 'email', status: 'deactivated', verified: true, flagged: true, createdAt: iso(day(-200, 12)), company: '', notes: 'Account deactivated at customer request (sample).' },
  ];

  const employees = [
    { id: 'emp_d1', role: 'driver', employeeNo: 'RR-D01', name: 'James Carter', email: 'driver@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 222 301', status: 'active', availability: 'on_trip', vehicleId: 'veh_1', licenceExpiry: iso(day(400, 0)), responsibilities: 'Executive sedan chauffeur — CBD and airport runs (sample).', createdAt: iso(day(-300, 9)) },
    { id: 'emp_d2', role: 'driver', employeeNo: 'RR-D02', name: 'Sofia Rossi', email: 'sofia.rossi@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 222 302', status: 'active', availability: 'on_trip', vehicleId: 'veh_3', licenceExpiry: iso(day(250, 0)), responsibilities: 'SUV and event transfers (sample).', createdAt: iso(day(-280, 9)) },
    { id: 'emp_d3', role: 'driver', employeeNo: 'RR-D03', name: 'Liam Nguyen', email: 'liam.nguyen@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 222 303', status: 'active', availability: 'available', vehicleId: 'veh_5', licenceExpiry: iso(day(90, 0)), responsibilities: 'People mover and group transfers (sample).', createdAt: iso(day(-200, 9)) },
    { id: 'emp_d4', role: 'driver', employeeNo: 'RR-D04', name: 'Aisha Rahman', email: 'aisha.rahman@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 222 304', status: 'active', availability: 'on_break', vehicleId: 'veh_2', licenceExpiry: iso(day(500, 0)), responsibilities: 'Executive sedan chauffeur (sample).', createdAt: iso(day(-150, 9)) },
    { id: 'emp_d5', role: 'driver', employeeNo: 'RR-D05', name: 'Marco Bianchi', email: 'marco.bianchi@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 222 305', status: 'suspended', availability: 'off_duty', vehicleId: '', licenceExpiry: iso(day(-10, 0)), responsibilities: 'Suspended pending licence renewal (sample).', createdAt: iso(day(-100, 9)) },
    { id: 'emp_o1', role: 'dispatcher', employeeNo: 'RR-O01', name: 'Ethan Brooks', email: 'dispatch@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 333 401', status: 'active', responsibilities: 'Daily dispatch, schedules and driver/vehicle assignment.', createdAt: iso(day(-260, 9)) },
    { id: 'emp_s1', role: 'support', employeeNo: 'RR-S01', name: 'Chloe Martin', email: 'support@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 444 501', status: 'active', responsibilities: 'Customer support, tickets and service-quality reviews.', createdAt: iso(day(-240, 9)) },
    { id: 'emp_s2', role: 'support', employeeNo: 'RR-S02', name: 'Noah Wilson', email: 'noah.wilson@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 444 502', status: 'active', responsibilities: 'Support tickets and lost property.', createdAt: iso(day(-120, 9)) },
    { id: 'emp_a1', role: 'admin', employeeNo: 'RR-A01', name: 'Ava Thompson', email: 'admin@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 555 601', status: 'active', responsibilities: 'Operations manager — bookings, fleet, staff and reports.', createdAt: iso(day(-360, 9)) },
    { id: 'emp_x1', role: 'superadmin', employeeNo: 'RR-X01', name: 'Alexander Grant', email: 'superadmin@rentelrexx.demo', password: 'Demo@1234', countryCode: '+61', phone: '410 666 701', status: 'active', responsibilities: 'System owner — admin accounts, roles and system settings.', createdAt: iso(day(-400, 9)) },
  ];

  const person = (p) => ({ id: p.id, name: p.name, role: p.role });
  const byId = Object.fromEntries([...customers, ...employees].map((p) => [p.id, p]));
  const sys = { id: 'system', name: 'Rentel Rexx system', role: 'system' };
  const admin = person(byId.emp_a1);
  const dispatcher = person(byId.emp_o1);

  // ------------------------------------------------------------------ bookings
  let refN = 0;
  const REF_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const mkRef = () => {
    refN += 1;
    let s = '';
    let x = refN * 7919 + 104729;
    for (let i = 0; i < 5; i += 1) { s += REF_CHARS[x % REF_CHARS.length]; x = Math.floor(x / REF_CHARS.length) + i * 13; }
    return `RRX-${s}`;
  };

  const snapshot = (c) => ({ name: c.name, email: c.email, countryCode: c.countryCode, phone: c.phone, contactMethod: c.contactMethod });

  /**
   * b(): build a booking with a plausible history for its status.
   * opts.flow: how far the driver progressed (index into TRIP_FLOW) — or explicit tripStatus.
   */
  function b(o) {
    const c = byId[o.customerId];
    const created = o.createdAt ?? o.pickupAt - (2 + (refN % 5)) * DAY;
    const history = [{ at: iso(created), by: o.customerId ? person(c) : sys, action: 'Booking request submitted', detail: 'Submitted via the Rentel Rexx website.' }];
    const pushH = (t, by, action, detail = '') => history.push({ at: iso(t), by, action, detail });
    const status = o.status;
    const reached = (s) => ['confirmed', 'driver_assigned', 'in_progress', 'completed'].includes(s);
    if (status !== 'requested') pushH(created + 2 * HOUR, admin, 'Status changed to Under review');
    if (reached(status) || (status === 'cancelled' && o.driverId)) pushH(created + 5 * HOUR, admin, 'Booking confirmed', 'Customer contacted to confirm details.');
    if (o.driverId) {
      const d = byId[o.driverId];
      const v = vehicles.find((x) => x.id === o.vehicleId);
      pushH(created + 6 * HOUR, dispatcher, 'Driver and vehicle assigned', `${d.name} · ${v ? v.registration : ''}`);
    }
    const tripSteps = { acknowledged: 'Assignment acknowledged', en_route: 'Driver en route to pickup', arrived: 'Driver arrived at pickup', picked_up: 'Passenger picked up', started: 'Trip started', completed: 'Trip completed' };
    const flow = ['acknowledged', 'en_route', 'arrived', 'picked_up', 'started', 'completed'];
    const tripStatus = o.tripStatus ?? (o.driverId ? 'assigned' : null);
    if (o.driverId && tripStatus && tripStatus !== 'assigned') {
      const lastIdx = flow.indexOf(tripStatus === 'no_show' ? 'arrived' : tripStatus);
      const times = {
        acknowledged: created + 8 * HOUR,
        en_route: o.pickupAt - 35 * MIN,
        arrived: o.arrivedAt ?? o.pickupAt - 3 * MIN,
        picked_up: (o.arrivedAt ?? o.pickupAt) + 4 * MIN,
        started: (o.arrivedAt ?? o.pickupAt) + 6 * MIN,
        completed: o.completedAt ?? o.pickupAt + 55 * MIN,
      };
      const drv = person(byId[o.driverId]);
      flow.slice(0, lastIdx + 1).forEach((s) => {
        if (s === 'arrived' && o.arrivedAt === null) return; // arrival not recorded by driver
        pushH(times[s], drv, tripSteps[s]);
      });
      if (tripStatus === 'no_show') pushH(o.pickupAt + 20 * MIN, drv, 'Passenger no-show reported', 'Waited 20 minutes at the pickup point (sample).');
    }
    if (status === 'cancelled') pushH(o.cancelledAt ?? o.pickupAt - DAY, o.cancelledBy ?? admin, 'Booking cancelled', o.cancellationReason ?? '');
    if (status === 'rejected') pushH(created + 3 * HOUR, admin, 'Booking rejected', o.cancellationReason ?? '');

    const arrivedAt = o.arrivedAt === null ? null : o.arrivedAt ?? (['arrived', 'picked_up', 'started', 'completed', 'no_show'].includes(tripStatus) ? o.pickupAt - 3 * MIN : null);
    return {
      id: `bk_${refN + 1}`,
      reference: mkRef(),
      createdAt: iso(created),
      updatedAt: iso(history[history.length - 1] ? new Date(history[history.length - 1].at).getTime() : created),
      source: 'seed',
      customerId: o.customerId,
      customer: snapshot(c),
      type: o.type,
      pickup: { address: o.from.label, instructions: o.pickupInstructions ?? '', lat: o.from.lat, lng: o.from.lng },
      dropoff: { address: o.to ? o.to.label : '', lat: o.to?.lat, lng: o.to?.lng },
      stops: o.stops ?? [],
      pickupAt: iso(o.pickupAt),
      returnAt: o.returnAt ? iso(o.returnAt) : null,
      hours: o.hours ?? null,
      airport: o.airport ?? null,
      vehicleCategory: o.vehicleCategory,
      requestedVehicleId: o.requestedVehicleId ?? null,
      passengers: o.passengers ?? 1,
      luggage: o.luggage ?? { standard: 1, large: 0 },
      childSeats: o.childSeats ?? { count: 0, notes: '' },
      accessibility: o.accessibility ?? '',
      specialRequests: o.specialRequests ?? '',
      notes: o.notes ?? '',
      status,
      driverId: o.driverId ?? null,
      vehicleId: o.vehicleId ?? null,
      tripStatus: o.driverId ? tripStatus : null,
      arrivedAt: arrivedAt ? iso(arrivedAt) : null,
      gpsArrivalAt: o.gpsArrivalAt ? iso(o.gpsArrivalAt) : null,
      completedAt: tripStatus === 'completed' ? iso(o.completedAt ?? o.pickupAt + 55 * MIN) : null,
      cancellationReason: o.cancellationReason ?? '',
      history,
      internalNotes: o.internalNotes ?? [],
      reports: o.reports ?? [],
      isDemoSubmission: false,
    };
  }

  const A = PLACES;
  const melAirport = (direction, terminal, flightNumber) => ({ direction, airportId: 'MEL', name: 'Melbourne Airport (MEL)', terminal, flightNumber });

  const bookings = [
    // ---- Past, completed (punctuality variety) ----
    b({ customerId: 'cus_1', type: 'airport', from: A.airport, to: A.cbd, pickupAt: day(-12, 7, 30), vehicleCategory: 'executive_sedan', passengers: 1, luggage: { standard: 1, large: 1 }, airport: melAirport('pickup', 'T2 — International', 'QF 36'), status: 'completed', driverId: 'emp_d1', vehicleId: 'veh_1', tripStatus: 'completed', arrivedAt: day(-12, 7, 22), gpsArrivalAt: day(-12, 7, 21) }),
    b({ customerId: 'cus_1', type: 'one_way', from: A.cbd, to: A.mcg, pickupAt: day(-6, 18, 0), vehicleCategory: 'executive_sedan', passengers: 2, status: 'completed', driverId: 'emp_d1', vehicleId: 'veh_1', tripStatus: 'completed', arrivedAt: day(-6, 18, 14), gpsArrivalAt: day(-6, 18, 13), reports: [{ id: 'rep_1', type: 'delay', at: iso(day(-6, 17, 52)), by: person(byId.emp_d1), delayMinutes: 15, text: 'Heavy traffic on Flinders Street due to event closures (sample).' }] }),
    b({ customerId: 'cus_2', type: 'hourly', from: A.southyarra, to: null, hours: 4, pickupAt: day(-9, 10, 0), vehicleCategory: 'premium_suv', passengers: 3, status: 'completed', driverId: 'emp_d2', vehicleId: 'veh_3', tripStatus: 'completed', arrivedAt: day(-9, 9, 58), completedAt: day(-9, 14, 5), specialRequests: 'Several stops for property inspections (sample).' }),
    b({ customerId: 'cus_3', type: 'airport', from: A.toorak, to: A.airport, pickupAt: day(-4, 5, 15), vehicleCategory: 'executive_sedan', passengers: 1, airport: melAirport('dropoff', 'T2 — International', 'SQ 238'), status: 'completed', driverId: 'emp_d4', vehicleId: 'veh_2', tripStatus: 'completed', arrivedAt: day(-4, 5, 5), gpsArrivalAt: day(-4, 5, 4) }),
    b({ customerId: 'cus_4', type: 'return', from: A.brighton, to: A.crown, pickupAt: day(-3, 18, 30), returnAt: day(-3, 23, 30), vehicleCategory: 'people_mover', passengers: 6, luggage: { standard: 0, large: 0 }, status: 'completed', driverId: 'emp_d3', vehicleId: 'veh_5', tripStatus: 'completed', arrivedAt: day(-3, 18, 41), completedAt: day(-4 + 1, 23, 59), specialRequests: 'Gala dinner — formal attire (sample).' }),
    b({ customerId: 'cus_5', type: 'one_way', from: A.carlton, to: A.docklands, pickupAt: day(-2, 9, 0), vehicleCategory: 'executive_sedan', passengers: 1, status: 'completed', driverId: 'emp_d1', vehicleId: 'veh_1', tripStatus: 'completed', arrivedAt: null }),
    b({ customerId: 'cus_2', type: 'one_way', from: A.hawthorn, to: A.cbd, pickupAt: day(-1, 8, 15), vehicleCategory: 'premium_suv', passengers: 2, status: 'completed', driverId: 'emp_d2', vehicleId: 'veh_3', tripStatus: 'completed', arrivedAt: day(-1, 8, 16) }),
    b({ customerId: 'cus_1', type: 'one_way', from: A.southbank, to: A.stkilda, pickupAt: day(-1, 19, 30), vehicleCategory: 'executive_sedan', passengers: 2, status: 'completed', driverId: 'emp_d1', vehicleId: 'veh_1', tripStatus: 'completed', arrivedAt: day(-1, 19, 27) }),
    // ---- Past, cancelled / no-show / rejected ----
    b({ customerId: 'cus_3', type: 'one_way', from: A.fitzroy, to: A.richmond, pickupAt: day(-5, 20, 0), vehicleCategory: 'executive_sedan', passengers: 2, status: 'cancelled', driverId: 'emp_d4', vehicleId: 'veh_2', tripStatus: 'no_show', arrivedAt: day(-5, 19, 57), cancellationReason: 'Passenger no-show (sample).', cancelledAt: day(-5, 20, 25), cancelledBy: person(byId.emp_d4) }),
    b({ customerId: 'cus_5', type: 'hourly', from: A.cbd, to: null, hours: 3, pickupAt: day(-7, 13, 0), vehicleCategory: 'premium_suv', passengers: 2, status: 'cancelled', cancellationReason: 'Customer changed plans (sample).', cancelledAt: day(-8, 11, 0), cancelledBy: person(byId.cus_5) }),
    b({ customerId: 'cus_4', type: 'one_way', from: A.essendon, to: A.portmelb, pickupAt: day(-10, 6, 0), vehicleCategory: 'people_mover', passengers: 7, status: 'rejected', cancellationReason: 'No people mover available at the requested time (sample).' }),

    // ---- Today ----
    b({ customerId: 'cus_1', type: 'airport', from: A.cbd, to: A.airport, pickupAt: today(melParts(now).h >= 22 ? 23 : melParts(now).h + 1, 30), vehicleCategory: 'executive_sedan', passengers: 1, luggage: { standard: 1, large: 1 }, airport: melAirport('dropoff', 'T1 — Qantas Domestic', 'QF 425'), status: 'driver_assigned', driverId: 'emp_d1', vehicleId: 'veh_1', tripStatus: 'acknowledged', pickupInstructions: 'Hotel lobby, Collins Street entrance (sample).', createdAt: day(-2, 14) }),
    b({ customerId: 'cus_2', type: 'one_way', from: A.richmond, to: A.southbank, pickupAt: now - 25 * MIN, vehicleCategory: 'premium_suv', passengers: 3, status: 'in_progress', driverId: 'emp_d2', vehicleId: 'veh_3', tripStatus: 'started', arrivedAt: now - 33 * MIN, gpsArrivalAt: now - 34 * MIN }),
    b({ customerId: 'cus_4', type: 'one_way', from: A.brighton, to: A.cbd, pickupAt: now - 40 * MIN, vehicleCategory: 'executive_sedan', passengers: 1, status: 'driver_assigned', driverId: 'emp_d4', vehicleId: 'veh_2', tripStatus: 'en_route', arrivedAt: null, reports: [{ id: 'rep_2', type: 'delay', at: iso(now - 50 * MIN), by: person(byId.emp_d4), delayMinutes: 20, text: 'Accident on Nepean Highway — expect ~20 min delay (sample).' }], createdAt: day(-1, 9) }),
    b({ customerId: 'cus_1', type: 'hourly', from: A.southbank, to: null, hours: 3, pickupAt: today(melParts(now).h >= 21 ? 23 : melParts(now).h + 3, 0), vehicleCategory: 'executive_sedan', passengers: 2, status: 'driver_assigned', driverId: 'emp_d1', vehicleId: 'veh_1', tripStatus: 'assigned', specialRequests: 'Client meetings in the CBD — please wait between stops (sample).', createdAt: day(-1, 16) }),
    b({ customerId: 'cus_3', type: 'one_way', from: A.carlton, to: A.mcg, pickupAt: today(melParts(now).h >= 22 ? 23 : melParts(now).h + 2, 15), vehicleCategory: 'people_mover', passengers: 5, status: 'confirmed', createdAt: day(-1, 11) }),

    // ---- Upcoming ----
    b({ customerId: 'cus_1', type: 'return', from: A.toorak, to: A.essendon, pickupAt: day(2, 9, 0), returnAt: day(2, 17, 30), vehicleCategory: 'executive_sedan', passengers: 2, status: 'confirmed', createdAt: day(-1, 12) }),
    b({ customerId: 'cus_5', type: 'airport', from: A.airport, to: A.hawthorn, pickupAt: day(1, 21, 45), vehicleCategory: 'premium_suv', passengers: 2, luggage: { standard: 2, large: 2 }, airport: melAirport('pickup', 'T3 — Virgin Australia Domestic', 'VA 869'), status: 'driver_assigned', driverId: 'emp_d1', vehicleId: 'veh_1', tripStatus: 'assigned', createdAt: day(-1, 8) }),
    b({ customerId: 'cus_4', type: 'hourly', from: A.brighton, to: null, hours: 6, pickupAt: day(3, 11, 0), vehicleCategory: 'people_mover', passengers: 6, status: 'driver_assigned', driverId: 'emp_d3', vehicleId: 'veh_5', tripStatus: 'acknowledged', childSeats: { count: 1, notes: 'Booster seat for a 6-year-old (sample).' }, createdAt: day(-2, 9) }),
    b({ customerId: 'cus_2', type: 'one_way', from: A.docklands, to: A.toorak, pickupAt: day(1, 18, 0), vehicleCategory: 'executive_sedan', passengers: 1, status: 'under_review', createdAt: now - 20 * HOUR }),
    b({ customerId: 'cus_3', type: 'airport', from: A.southbank, to: A.airport, pickupAt: day(4, 6, 0), vehicleCategory: 'executive_sedan', passengers: 2, luggage: { standard: 2, large: 1 }, airport: melAirport('dropoff', 'T2 — International', 'CX 104'), status: 'requested', createdAt: now - 3 * HOUR }),
    b({ customerId: 'cus_1', type: 'one_way', from: A.cbd, to: A.brighton, pickupAt: day(6, 19, 0), vehicleCategory: 'premium_suv', passengers: 3, status: 'requested', specialRequests: 'Anniversary dinner — please be discreet (sample).', createdAt: now - 1 * HOUR }),
    b({ customerId: 'cus_5', type: 'one_way', from: A.fitzroy, to: A.crown, pickupAt: day(2, 20, 0), vehicleCategory: 'electric', passengers: 2, status: 'requested', accessibility: 'Passenger uses a folding walker (sample).', createdAt: now - 5 * HOUR }),
  ];

  const bkByRef = (i) => bookings[i];

  // ------------------------------------------------------------------ ratings (only on completed trips)
  const ratings = [
    { id: 'rat_1', bookingId: bkByRef(0).id, customerId: 'cus_1', driverId: 'emp_d1', vehicleId: 'veh_1', score: 5, comment: 'Sample feedback: chauffeur was waiting at arrivals and helped with luggage.', createdAt: iso(day(-12, 12)), flagged: false, reviewNotes: [], reviewOutcome: '' },
    { id: 'rat_2', bookingId: bkByRef(1).id, customerId: 'cus_1', driverId: 'emp_d1', vehicleId: 'veh_1', score: 3, comment: 'Sample feedback: arrived later than booked, but kept me informed.', createdAt: iso(day(-6, 21)), flagged: true, reviewNotes: [{ at: iso(day(-5, 10)), by: 'Chloe Martin', text: 'Delay was reported by the driver in advance — event road closures (sample).' }], reviewOutcome: '' },
    { id: 'rat_3', bookingId: bkByRef(2).id, customerId: 'cus_2', driverId: 'emp_d2', vehicleId: 'veh_3', score: 5, comment: 'Sample feedback: very patient between stops.', createdAt: iso(day(-9, 18)), flagged: false, reviewNotes: [], reviewOutcome: '' },
    { id: 'rat_4', bookingId: bkByRef(3).id, customerId: 'cus_3', driverId: 'emp_d4', vehicleId: 'veh_2', score: 4, comment: 'Sample feedback: smooth early-morning airport run.', createdAt: iso(day(-4, 9)), flagged: false, reviewNotes: [], reviewOutcome: '' },
    { id: 'rat_5', bookingId: bkByRef(4).id, customerId: 'cus_4', driverId: 'emp_d3', vehicleId: 'veh_5', score: 2, comment: 'Sample feedback: late for the outbound pickup and the van interior needed a clean.', createdAt: iso(day(-2, 10)), flagged: true, reviewNotes: [], reviewOutcome: '' },
    { id: 'rat_6', bookingId: bkByRef(6).id, customerId: 'cus_2', driverId: 'emp_d2', vehicleId: 'veh_3', score: 5, comment: '', createdAt: iso(day(-1, 12)), flagged: false, reviewNotes: [], reviewOutcome: '' },
  ];

  // ------------------------------------------------------------------ support tickets
  const support1 = person(byId.emp_s1);
  const support2 = person(byId.emp_s2);
  const tk = (o) => ({
    id: `tk_${o.n}`,
    reference: `TK-${1040 + o.n}`,
    createdAt: iso(o.createdAt),
    updatedAt: iso(o.updatedAt ?? o.createdAt),
    customerId: o.customerId,
    bookingId: o.bookingId ?? null,
    category: o.category,
    priority: o.priority,
    status: o.status,
    assigneeId: o.assigneeId ?? null,
    subject: o.subject,
    description: o.description,
    escalated: !!o.escalated,
    source: o.source ?? 'customer_portal',
    activity: [{ id: `ta_${o.n}_0`, at: iso(o.createdAt), by: person(byId[o.customerId]), type: 'created', text: 'Ticket created.', internal: false }, ...(o.activity ?? [])],
  });
  const tickets = [
    tk({ n: 1, customerId: 'cus_4', bookingId: bkByRef(4).id, category: 'late_arrival', priority: 'high', status: 'in_progress', assigneeId: 'emp_s1', createdAt: day(-2, 11), subject: 'Outbound pickup was late', description: 'Sample ticket: the chauffeur arrived about 10 minutes after the booked time for our gala pickup.', activity: [{ id: 'ta_1_1', at: iso(day(-2, 12)), by: support1, type: 'assignment', text: 'Assigned to Chloe Martin.', internal: true }, { id: 'ta_1_2', at: iso(day(-2, 13)), by: support1, type: 'communication', text: 'Called the customer to apologise and gather details (sample).', internal: false }] }),
    tk({ n: 2, customerId: 'cus_4', bookingId: bkByRef(4).id, category: 'vehicle_condition', priority: 'normal', status: 'open', createdAt: day(-2, 11, 20), subject: 'Van interior not clean', description: 'Sample ticket: there was litter in the third row of the people mover.' }),
    tk({ n: 3, customerId: 'cus_1', bookingId: bkByRef(7).id, category: 'lost_property', priority: 'normal', status: 'waiting', assigneeId: 'emp_s2', createdAt: day(-1, 22), subject: 'Left an umbrella in the car', description: 'Sample ticket: black umbrella left on the back seat.', activity: [{ id: 'ta_3_1', at: iso(now - 10 * HOUR), by: support2, type: 'note', text: 'Driver confirmed the umbrella is in the vehicle (sample).', internal: true }, { id: 'ta_3_2', at: iso(now - 9 * HOUR), by: support2, type: 'communication', text: 'Emailed customer to arrange collection (sample).', internal: false }] }),
    tk({ n: 4, customerId: 'cus_2', bookingId: bkByRef(19).id, category: 'booking_change', priority: 'normal', status: 'assigned', assigneeId: 'emp_s1', createdAt: now - 6 * HOUR, subject: 'Change pickup time', description: 'Sample ticket: could the pickup be moved 30 minutes later?' }),
    tk({ n: 5, customerId: 'cus_3', bookingId: bkByRef(8).id, category: 'general', priority: 'low', status: 'resolved', assigneeId: 'emp_s2', createdAt: day(-5, 21), updatedAt: day(-4, 10), subject: 'No-show recorded incorrectly?', description: 'Sample ticket: I was at a different entrance and missed the driver.', activity: [{ id: 'ta_5_1', at: iso(day(-4, 10)), by: support2, type: 'status', text: 'Status changed to Resolved — explained pickup point procedure (sample).', internal: false }] }),
    tk({ n: 6, customerId: 'cus_5', bookingId: null, category: 'payment', priority: 'low', status: 'closed', assigneeId: 'emp_s1', createdAt: day(-15, 9), updatedAt: day(-14, 9), subject: 'Invoice question', description: 'Sample ticket: asked how invoices will be issued.' }),
    tk({ n: 7, customerId: 'cus_1', bookingId: bkByRef(1).id, category: 'driver_behaviour', priority: 'urgent', status: 'in_progress', assigneeId: 'emp_s1', escalated: true, createdAt: day(-5, 9), subject: 'Concern about driving speed', description: 'Sample ticket: customer felt the driver was rushing after the delay.', activity: [{ id: 'ta_7_1', at: iso(day(-5, 11)), by: support1, type: 'escalation', text: 'Escalated to admin for review (sample).', internal: true }] }),
  ];

  // ------------------------------------------------------------------ notifications
  let nN = 0;
  const nt = (userId, t, type, title, body, link, read = false) => ({ id: `nt_${(nN += 1)}`, userId, at: iso(t), type, title, body, link, read });
  const notifications = [
    nt('cus_1', now - 1 * HOUR, 'booking', 'Booking request received', `We have received request ${bookings[21].reference}. Our team will confirm the details with you.`, `/account/bookings/${bookings[21].id}`),
    nt('cus_1', day(-1, 17), 'trip', 'Chauffeur assigned', `James Carter will be your chauffeur for ${bookings[11].reference}.`, `/account/bookings/${bookings[11].id}`),
    nt('cus_1', day(-1, 22), 'trip', 'Trip completed', `Thanks for travelling with Rentel Rexx. You can rate trip ${bookings[7].reference}.`, `/account/bookings/${bookings[7].id}`, true),
    nt('emp_d1', day(-1, 16), 'assignment', 'New assignment', `${bookings[14].reference} — hourly hire from Southbank.`, `/driver/trips/${bookings[14].id}`),
    nt('emp_d1', day(-1, 8), 'assignment', 'New assignment', `${bookings[17].reference} — airport pickup, ${bookings[17].airport.flightNumber}.`, `/driver/trips/${bookings[17].id}`),
    nt('emp_d1', day(-2, 15), 'assignment', 'New assignment', `${bookings[11].reference} — airport drop-off.`, `/driver/trips/${bookings[11].id}`, true),
    nt('emp_s1', now - 6 * HOUR, 'ticket', 'Ticket assigned to you', 'TK-1044 · Change pickup time', '/support/tickets/tk_4'),
    nt('emp_s1', now - 50 * MIN, 'trip', 'Delay reported', `${bookings[13].reference}: driver reported a ~20 min delay.`, `/support/bookings/${bookings[13].id}`),
    nt('emp_a1', now - 1 * HOUR, 'booking', 'New booking request', `${bookings[21].reference} from Olivia Bennett.`, `/admin/bookings/${bookings[21].id}`),
    nt('emp_a1', day(-5, 11), 'ticket', 'Ticket escalated', 'TK-1047 · Concern about driving speed', '/admin/tickets'),
    nt('emp_o1', now - 3 * HOUR, 'booking', 'New booking request', `${bookings[20].reference} needs review and assignment.`, `/ops/bookings/${bookings[20].id}`),
    nt('emp_o1', now - 50 * MIN, 'trip', 'Delay reported', `${bookings[13].reference}: Aisha Rahman reported a ~20 min delay.`, `/ops/bookings/${bookings[13].id}`),
  ];

  // ------------------------------------------------------------------ activity log
  let aN = 0;
  const act = (t, actor, action, entityType, entityId, summary) => ({ id: `ac_${(aN += 1)}`, at: iso(t), actor, action, entityType, entityId, summary });
  const activity = [
    act(now - 1 * HOUR, person(byId.cus_1), 'booking.created', 'booking', bookings[21].id, `New booking request ${bookings[21].reference}`),
    act(now - 50 * MIN, person(byId.emp_d4), 'trip.report', 'booking', bookings[13].id, `Delay reported on ${bookings[13].reference}`),
    act(now - 33 * MIN, person(byId.emp_d2), 'trip.status', 'booking', bookings[12].id, `Arrived at pickup for ${bookings[12].reference}`),
    act(now - 25 * MIN, person(byId.emp_d2), 'trip.status', 'booking', bookings[12].id, `Trip started for ${bookings[12].reference}`),
    act(now - 3 * HOUR, person(byId.cus_3), 'booking.created', 'booking', bookings[20].id, `New booking request ${bookings[20].reference}`),
    act(now - 6 * HOUR, person(byId.cus_2), 'ticket.created', 'ticket', 'tk_4', 'Ticket TK-1044 opened'),
    act(day(-1, 16), dispatcher, 'booking.assign', 'booking', bookings[14].id, `Assigned James Carter · RRX-001 to ${bookings[14].reference}`),
    act(day(-2, 14), admin, 'vehicle.update', 'vehicle', 'veh_5', 'Maintenance note added to RRX-005'),
    act(day(-3, 10), person(byId.emp_x1), 'employee.update', 'employee', 'emp_d5', 'Suspended Marco Bianchi (licence renewal)'),
  ].sort((x, y) => y.at.localeCompare(x.at));

  return {
    version: 1,
    seededAt: iso(now),
    settings,
    customers,
    employees,
    vehicles,
    bookings,
    tickets,
    ratings,
    notifications,
    activity,
    contactMessages: [],
  };
}

/** Demo credentials (documented in README and shown on sign-in screens). */
export const DEMO_ACCOUNTS = [
  { role: 'customer', label: 'Customer', email: 'customer@rentelrexx.demo', password: 'Demo@1234', name: 'Olivia Bennett' },
  { role: 'driver', label: 'Driver', email: 'driver@rentelrexx.demo', password: 'Demo@1234', name: 'James Carter' },
  { role: 'support', label: 'Support Staff', email: 'support@rentelrexx.demo', password: 'Demo@1234', name: 'Chloe Martin' },
  { role: 'dispatcher', label: 'Dispatcher', email: 'dispatch@rentelrexx.demo', password: 'Demo@1234', name: 'Ethan Brooks' },
  { role: 'admin', label: 'Admin', email: 'admin@rentelrexx.demo', password: 'Demo@1234', name: 'Ava Thompson' },
  { role: 'superadmin', label: 'Super Admin', email: 'superadmin@rentelrexx.demo', password: 'Demo@1234', name: 'Alexander Grant' },
];
