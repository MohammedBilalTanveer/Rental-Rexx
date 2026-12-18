# Rentel Rexx frontend — architecture & conventions

Frontend-only React 18 + Vite + react-router-dom v6 + lucide-react. **No other dependencies** (no Tailwind, no chart or map libraries). Plain CSS with design tokens.

## Brand rules
- The company name is exactly **Rentel Rexx**. Never use generic names ("Premium Car Rental", etc.) as the company name.
- Do not invent prices, fares, testimonials, awards, statistics, real phone numbers, or vehicle specifications. Placeholder content must be clearly labelled as sample/"to be confirmed by Rentel Rexx". Company contact details come from `db.settings.company`.
- Never present sample GPS or arrival data as live. Label it "sample" / "demo".
- Bookings submitted are demo requests stored in this browser — say so in the UI.

## Folders
```
src/app/            App.jsx (all routes), PortalLayout.jsx (sidebar+topbar), guards.jsx, navigation.js
src/components/ui/  UI primitives — import from '../../components/ui'
src/components/ops/ Shared ops widgets (JourneySummary, PassengerSummary, RouteLine, TripMeta, DriverReports, BookingNotes, AssignDialog, usePortalBase, mapsLink, bookingTypeLabel)
src/data/           constants.js (ALL status values/labels/tones), seed.js (sample data), store.js (localStorage store)
src/services/       Data access layer. UI never touches localStorage. Future backend replaces these.
src/hooks/useData.js useDB, useSession, useCurrentUser, useNow, useAction, useTitle
src/utils/time.js   Melbourne-time formatting & input helpers
src/assets/media.js Local photo paths (Unsplash licence), HERO_IMAGE, photoUrl(key,w), FALLBACK_VEHICLE_IMAGE
src/styles/         tokens.css, base.css, components.css, portal.css (global)
src/features/<area>/ Page components (one default export per route file). Put area-specific CSS in
                    src/features/<area>/<area>.css and import it from the pages that need it.
```
Every route file already exists as a stub (see `src/app/App.jsx`). Replace the stub body; keep the file name and default export. You may add extra component files inside your own feature folder.

## Data access
- Read: `const db = useDB();` then derive with `useMemo`. Shape: `db.settings, db.customers, db.employees, db.vehicles, db.bookings, db.tickets, db.ratings, db.notifications, db.activity, db.contactMessages`. See `src/data/seed.js` for exact record shapes.
- Current user: `const user = useCurrentUser();` (customer or employee record; `user.role`). Actor stamp for services: `actorOf(user)` from `services/core`.
- Write: call async service functions (they simulate latency, persist, notify other roles, and log activity). Wrap with `useAction`:
  ```js
  const toast = useToast();
  const [run, { loading, error, fieldErrors }] = useAction((x) => setBookingStatus(id, 'confirmed', actorOf(user)), { success: 'Booking confirmed', toast });
  ```
  Services throw `ServiceError(message, fieldErrors)`; show `error` / `fieldErrors.<field>`.
- Services (see each file for full signatures):
  - `services/bookings.js`: getBooking, bookingsForCustomer, bookingsForDriver, filterBookings(db, {q,status('open'|status),dateFrom,dateTo,driverId('unassigned'|id),vehicleId,type,customerId}), findConflicts, punctuality(b, grace, now) → {key,minutes,source,overdue}, needsAttention(db,b,now) → string|null, validateBookingRequest, submitBooking(form, user|null), setBookingStatus(id,status,actor,reason), assignBooking(id,{driverId,vehicleId},actor), unassignBooking, rescheduleBooking(id,{pickupAt,returnAt},actor,reason), addBookingNote, updateBookingDetails, advanceTrip(id,next,actor), tripNextStep(b), reportTripIssue(id,{type,text,delayMinutes},actor), customerChangeRequest(id,{kind:'cancel'|'change',message},user)
  - `services/people.js`: saveCustomer, setCustomerStatus, toggleCustomerFlag, updateOwnProfile, changeOwnPassword, saveEmployee, setEmployeeStatus, setAvailability, drivers, activeDrivers
  - `services/fleet.js`: vehicleImage(v,w), vehicleName(v), categoryLabel(db,id), gpsStatus(v,now), saveVehicle, setVehicleStatus, addMaintenanceNote, saveVehicleDocuments, deleteVehicle, simulateGpsPing
  - `services/support.js`: createTicket, assignTicket, setTicketStatus, setTicketPriority, addTicketEntry(id,{type:'note'|'communication',text,channel},actor), customerReply, escalateTicket, submitRating, toggleRatingFlag, addRatingReview(id,{text,outcome},actor), notificationsFor, markNotificationRead, markAllNotificationsRead, submitContactMessage
  - `services/auth.js`: signIn({email,password,scope:'customer'|'staff'}), signOut, startRegistration, completeRegistration, signInAsDemo(account), currentUser
  - `services/settings.js`: updateSettings(patch, actor, summary), updateRolePermissions(role, perms, actor), hasPermission(db,user,perm), resetDemoData()
  - `services/reports.js`: inRange, bookingVolumeByDay, statusCounts, driverPunctuality, vehicleUtilisation, ratingSummary, ticketSummary, toCSV(rows, columns), downloadCSV(name,csv)
- Demo accounts: `DEMO_ACCOUNTS` in `data/seed.js` (password `Demo@1234`).

## Status values
Always use `src/data/constants.js` (BOOKING_STATUS_META, TRIP_STATUS_META, TRIP_FLOW, TRIP_ACTION_LABELS, DRIVER_REPORT_TYPES, TICKET_*, VEHICLE_STATUS_META, PUNCTUALITY_META, ROLE_LABELS, etc.) and the badge components (BookingStatusBadge, TripStatusBadge, TicketStatusBadge, PriorityBadge, VehicleStatusBadge, AccountStatusBadge, PunctualityBadge, GpsStatusBadge, AvailabilityBadge, RoleBadge). Badges always carry text, never colour alone.

## UI primitives (components/ui)
Button (variant primary|gold|outline|ghost|danger|danger-solid|outline-light, size sm|lg, `to` for links, `loading`, `icon`), Field (wraps ONE control; wires label, hint, error, aria), Input, Select (`options` array or object, `placeholder`), Textarea, Checkbox, SearchInput, Badge, Notice, DemoNotice, Panel (title, actions, footer, flush), PageHeader (title, subtitle, actions, breadcrumb), Stat, EmptyState, Spinner, LoadingBlock, Tabs, Stars, StarInput, Avatar, KV (definition list), Timeline (history entries), Modal (open, title, description, onClose, footer, wide, drawer), ConfirmDialog, useToast, DataTable (columns [{key,label,render,hideLabel}], rows, rowLink(row)→path; collapses to cards on mobile), Wordmark.

CSS utility classes (base.css/components.css/portal.css): container, stack, stack-sm, stack-lg, row, row-between, cluster, grid-2/3/4, grid-auto, split (main + 360px side), split-even, form-grid (+ .full), form-actions, toolbar (filter bar in a panel), list (+ list-link), muted, small, xs, strong, mono, eyebrow, segmented (radio pills), hbar/hbar-track/hbar-fill, bars/bar/bar-fill/bar-label/bar-value, kv, timeline, notice, tone-*.

Tokens: see `src/styles/tokens.css` (navy-950…500, gold-700…100, ivory, paper, sand, ink, muted, line, status colours, --font-display Cormorant Garamond, --font-sans Manrope, spacing --sp-*, radii --r-*).

## Pages inside portals
Pages render inside `PortalLayout` (sidebar + topbar already there). Start each page with `useTitle('…')` and `<PageHeader …/>`. Use Panels, DataTable and filters (`.toolbar` inside a flush Panel). Shared pages are mounted under several portals — build links with `const base = usePortalBase();` e.g. `` `${base}/bookings/${b.id}` ``.

Mount `AssignDialog` conditionally so it re-initialises: `{assignOpen && <AssignDialog open booking={b} onClose={() => setAssignOpen(false)} />}`.

Permissions (editable by super admin): `hasPermission(db, user, 'bookings.manage')` etc. Hide/disable actions the role lacks.

## Quality bar
Premium, calm, professional; not a generic template. Responsive to 360px with no horizontal overflow; tables collapse; forms single-column on mobile. Keyboard accessible, labelled fields, visible focus, `prefers-reduced-motion` respected. Realistic loading/empty/error/success states. No console errors. Run `npx vite build` from the project root to check compilation before finishing.
