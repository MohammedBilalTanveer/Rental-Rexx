// Shared status values, roles and labels. Every portal reads these so statuses never drift.

export const BRAND = {
  name: 'Rentel Rexx',
  tagline: 'Chauffeur-driven · Melbourne',
};

export const ROLES = {
  CUSTOMER: 'customer',
  DRIVER: 'driver',
  DISPATCHER: 'dispatcher',
  SUPPORT: 'support',
  ADMIN: 'admin',
  SUPER_ADMIN: 'superadmin',
};

export const EMPLOYEE_ROLES = [ROLES.DRIVER, ROLES.DISPATCHER, ROLES.SUPPORT, ROLES.ADMIN, ROLES.SUPER_ADMIN];

export const ROLE_LABELS = {
  customer: 'Customer',
  driver: 'Driver',
  dispatcher: 'Operations / Dispatcher',
  support: 'Support Staff',
  admin: 'Admin',
  superadmin: 'Super Admin',
};

/** Where each role lands after sign-in. */
export const ROLE_HOME = {
  customer: '/account',
  driver: '/driver',
  dispatcher: '/ops',
  support: '/support',
  admin: '/admin',
  superadmin: '/admin',
};

/** Which portal route prefixes each role may open (frontend guard only — not production security). */
export const PORTAL_ACCESS = {
  account: [ROLES.CUSTOMER],
  driver: [ROLES.DRIVER, ROLES.SUPER_ADMIN],
  support: [ROLES.SUPPORT, ROLES.ADMIN, ROLES.SUPER_ADMIN],
  ops: [ROLES.DISPATCHER, ROLES.ADMIN, ROLES.SUPER_ADMIN],
  admin: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
  system: [ROLES.SUPER_ADMIN],
};

export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  DEACTIVATED: 'deactivated',
};
export const ACCOUNT_STATUS_META = {
  active: { label: 'Active', tone: 'ok' },
  suspended: { label: 'Suspended', tone: 'warn' },
  deactivated: { label: 'Deactivated', tone: 'neutral' },
};

// ---- Bookings ----
export const BOOKING_STATUS = {
  REQUESTED: 'requested',
  UNDER_REVIEW: 'under_review',
  CONFIRMED: 'confirmed',
  DRIVER_ASSIGNED: 'driver_assigned',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  REJECTED: 'rejected',
};
export const BOOKING_STATUS_META = {
  requested: { label: 'Requested', tone: 'gold', customerLabel: 'Request received' },
  under_review: { label: 'Under review', tone: 'violet', customerLabel: 'Under review' },
  confirmed: { label: 'Confirmed', tone: 'info', customerLabel: 'Confirmed' },
  driver_assigned: { label: 'Driver assigned', tone: 'info', customerLabel: 'Chauffeur assigned' },
  in_progress: { label: 'In progress', tone: 'warn', customerLabel: 'Trip in progress' },
  completed: { label: 'Completed', tone: 'ok', customerLabel: 'Completed' },
  cancelled: { label: 'Cancelled', tone: 'neutral', customerLabel: 'Cancelled' },
  rejected: { label: 'Rejected', tone: 'danger', customerLabel: 'Unable to fulfil' },
};
/** Bookings still "open" from an operations point of view. */
export const OPEN_BOOKING_STATUSES = ['requested', 'under_review', 'confirmed', 'driver_assigned', 'in_progress'];
export const PENDING_BOOKING_STATUSES = ['requested', 'under_review'];
export const UPCOMING_BOOKING_STATUSES = ['confirmed', 'driver_assigned'];

// ---- Trip progress (driver-entered) ----
export const TRIP_STATUS = {
  ASSIGNED: 'assigned',
  ACKNOWLEDGED: 'acknowledged',
  EN_ROUTE: 'en_route',
  ARRIVED: 'arrived',
  PICKED_UP: 'picked_up',
  STARTED: 'started',
  COMPLETED: 'completed',
  NO_SHOW: 'no_show',
  CANCELLED: 'cancelled',
};
export const TRIP_STATUS_META = {
  assigned: { label: 'New assignment', tone: 'gold' },
  acknowledged: { label: 'Acknowledged', tone: 'info' },
  en_route: { label: 'En route to pickup', tone: 'violet' },
  arrived: { label: 'Arrived at pickup', tone: 'violet' },
  picked_up: { label: 'Passenger picked up', tone: 'warn' },
  started: { label: 'Trip started', tone: 'warn' },
  completed: { label: 'Trip completed', tone: 'ok' },
  no_show: { label: 'No-show', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};
/** Linear driver progression; each step lists the next allowed step. */
export const TRIP_FLOW = ['assigned', 'acknowledged', 'en_route', 'arrived', 'picked_up', 'started', 'completed'];
export const TRIP_ACTION_LABELS = {
  acknowledged: 'Acknowledge assignment',
  en_route: 'Mark en route',
  arrived: 'Mark arrived at pickup',
  picked_up: 'Mark passenger picked up',
  started: 'Start trip',
  completed: 'Complete trip',
};

export const DRIVER_REPORT_TYPES = {
  delay: 'Delay',
  no_show: 'Passenger no-show',
  cancellation: 'Cancellation',
  vehicle_issue: 'Vehicle issue',
  incident: 'Incident',
};

// ---- Punctuality ----
export const PUNCTUALITY_META = {
  early: { label: 'Early', tone: 'info' },
  on_time: { label: 'On time', tone: 'ok' },
  delayed: { label: 'Delayed', tone: 'danger' },
  not_recorded: { label: 'Arrival not recorded', tone: 'neutral' },
  pending: { label: 'Not yet due', tone: 'neutral' },
};

// ---- Vehicles ----
export const VEHICLE_STATUS_META = {
  available: { label: 'Available', tone: 'ok' },
  assigned: { label: 'Assigned', tone: 'info' },
  in_service: { label: 'In service / maintenance', tone: 'warn' },
  inactive: { label: 'Inactive', tone: 'neutral' },
};
export const GPS_STATUS_META = {
  reporting: { label: 'Reporting (sample)', tone: 'ok' },
  stale: { label: 'Stale (sample)', tone: 'warn' },
  offline: { label: 'Offline (sample)', tone: 'neutral' },
  none: { label: 'No device', tone: 'neutral' },
};

// ---- Driver availability ----
export const AVAILABILITY_META = {
  available: { label: 'Available', tone: 'ok' },
  on_trip: { label: 'On a trip', tone: 'warn' },
  on_break: { label: 'On break', tone: 'violet' },
  off_duty: { label: 'Off duty', tone: 'neutral' },
};

// ---- Support tickets ----
export const TICKET_STATUS_META = {
  open: { label: 'Open', tone: 'gold' },
  assigned: { label: 'Assigned', tone: 'info' },
  in_progress: { label: 'In progress', tone: 'violet' },
  waiting: { label: 'Waiting for response', tone: 'warn' },
  resolved: { label: 'Resolved', tone: 'ok' },
  closed: { label: 'Closed', tone: 'neutral' },
};
export const OPEN_TICKET_STATUSES = ['open', 'assigned', 'in_progress', 'waiting'];
export const TICKET_PRIORITY_META = {
  low: { label: 'Low', tone: 'neutral' },
  normal: { label: 'Normal', tone: 'info' },
  high: { label: 'High', tone: 'warn' },
  urgent: { label: 'Urgent', tone: 'danger' },
};
export const TICKET_CATEGORIES = {
  late_arrival: 'Late arrival',
  driver_behaviour: 'Driver behaviour',
  vehicle_condition: 'Vehicle condition',
  booking_change: 'Booking changes',
  payment: 'Payment enquiry',
  lost_property: 'Lost property',
  general: 'General enquiry',
};

export const NOTIFICATION_TYPES = {
  booking: 'Booking',
  assignment: 'Assignment',
  trip: 'Trip update',
  ticket: 'Support',
  system: 'System',
};

export const CONTACT_METHODS = { email: 'Email', phone: 'Phone call', sms: 'SMS' };

export const COUNTRY_CODES = [
  { code: '+61', label: 'Australia (+61)' },
  { code: '+64', label: 'New Zealand (+64)' },
  { code: '+44', label: 'United Kingdom (+44)' },
  { code: '+1', label: 'United States / Canada (+1)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+91', label: 'India (+91)' },
  { code: '+86', label: 'China (+86)' },
  { code: '+81', label: 'Japan (+81)' },
];

/** Permission catalogue shown and edited on the super admin Roles screen (demo only). */
export const PERMISSIONS = {
  'bookings.view': 'View bookings',
  'bookings.manage': 'Confirm / reject / cancel bookings',
  'bookings.assign': 'Assign drivers and vehicles',
  'customers.manage': 'Manage customer records',
  'employees.manage': 'Manage employees',
  'admins.manage': 'Manage admin accounts',
  'fleet.manage': 'Manage fleet and vehicles',
  'gps.view': 'View fleet map (sample)',
  'tickets.manage': 'Manage support tickets',
  'ratings.review': 'Review ratings and feedback',
  'reports.view': 'View reports',
  'settings.content': 'Edit website content and booking options',
  'settings.system': 'System settings',
  'trips.update': 'Update own trip status',
};
