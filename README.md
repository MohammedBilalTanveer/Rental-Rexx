# Rentel Rexx — Website & Portals (Frontend Demonstration)

Rentel Rexx is a chauffeur-driven car booking and fleet management business operating in Melbourne, Australia.
This repository contains the complete **frontend-only** React application for Rentel Rexx: the public website,
the booking request form, and role-based portals for customers, drivers, support staff, dispatchers,
administrators and super administrators.

> **This is a demonstration build.** There is no backend. All data is sample data stored in your browser's
> `localStorage`. Booking requests are **not** sent to Rentel Rexx, no email/SMS/OTP is sent, no payments are
> taken, and map positions are **sample** locations — not live GPS.

## Quick start

Requirements: Node.js 18+ (tested on Node 22) and npm.

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:5173. Production build: `npm run build` (output in `dist/`), preview with `npm run preview`.
Because the app uses client-side routing, a production host must rewrite unknown paths to `index.html`.

## Demo accounts

All demo accounts use the password **`Demo@1234`**. Each sign-in screen also has one-click demo sign-in buttons.

| Role | Email | Sign-in page | Lands on |
| --- | --- | --- | --- |
| Customer | customer@rentelrexx.demo | `/signin` | `/account` |
| Driver | driver@rentelrexx.demo | `/staff/signin` | `/driver` |
| Support Staff | support@rentelrexx.demo | `/staff/signin` | `/support` |
| Dispatcher / Operations | dispatch@rentelrexx.demo | `/staff/signin` | `/ops` |
| Admin | admin@rentelrexx.demo | `/staff/signin` | `/admin` |
| Super Admin | superadmin@rentelrexx.demo | `/staff/signin` | `/admin` (+ System section, all portals) |

Customers can also register at `/register` (the OTP step is simulated — the code is shown on screen).
There is no public employee signup; employees are created in **Admin → Employees**.

**Reset Demo Data**: available in every portal's sidebar footer and user menu, and in Super Admin → System settings.

> Role protection in this build is interface-only (route guards and hidden navigation). It is **not production
> security**. A real backend must authenticate users and enforce every permission server-side.

## Suggested demonstration flow

1. Visit the public website (`/`), explore the fleet and services, then **Book a Ride** and submit a request.
2. Sign in as the **customer** — the request appears under *My bookings* with its reference.
3. Sign in as the **admin** (or **dispatcher**) — open the request, confirm it and assign a driver + vehicle
   (conflict check runs before assignment).
4. Sign in as the **driver** (`driver@rentelrexx.demo` is James Carter — assign to him) — acknowledge, mark en route,
   arrived, picked up, start and complete the trip, or report a delay/issue.
5. Sign in as **support** — see the trip's punctuality, open a ticket, add notes, escalate.
6. Back as the **customer** — see the status updates and notifications, and rate the completed trip.

## Project structure

```
src/
  app/              Router (App.jsx), portal layout, route guards, navigation config
  components/ui/    Design-system primitives (buttons, fields, tables, modals, badges, toasts…)
  components/ops/   Shared operations widgets (journey summary, assignment dialog, notes…)
  data/             constants.js (statuses/roles), seed.js (sample data), store.js (localStorage store)
  services/         Data access layer — the only code that reads/writes the store
  hooks/            useDB, useCurrentUser, useAction, useNow, useTitle
  features/         public-site, booking, auth, customer, driver, support, dispatch, admin, shared
  styles/           Design tokens and global styles
  assets/media.js   Photo manifest (incl. HERO_IMAGE)
docs/ARCHITECTURE.md  Conventions and service API overview
```

### Backend integration path

UI components never touch storage directly. Every read/write goes through `src/services/*`. To connect a real
API, replace the bodies of those service functions (e.g. `submitBooking`, `assignBooking`, `advanceTrip`) with HTTP
calls and swap `useDB()` reads for API queries. Status values live in one place (`src/data/constants.js`).

## Media & licensing

All media is stored locally in `public/media/` (about 7.3 MB), so the demo runs without an internet connection
(except the Google Fonts stylesheet, which falls back to system fonts offline).

- `public/media/photos/hero.jpg` (2560×1707) — homepage hero background, Unsplash “Matte black Mercedes-Benz sedan” (fzfwcn5rrtU, Unsplash License). The earlier hero video was removed.
- `public/media/photos/*.jpg` — 15 Unsplash photos (Unsplash License), 1600px wide. Sources are listed in
  `public/media/CREDITS.md` and as photo IDs in `src/assets/media.js`.
- To swap in Rentel Rexx photography, overwrite `public/media/photos/<key>.jpg` with the same file name.
- The Rentel Rexx wordmark is a temporary text-based mark. Replace with the official logo when supplied.

All imagery should be replaced with Rentel Rexx's own approved photography before launch.

## Content that must be confirmed by Rentel Rexx

Company contact details, service area, booking types, hourly limits, vehicle list and capacities, policies
(booking, cancellation, privacy, terms), FAQs, pricing approach, support categories and escalation contacts,
and any customer testimonials. All placeholders are editable in **Admin → Website & booking settings** and are
labelled as sample content in the UI. No prices, testimonials, statistics or awards are invented.

See `IMPLEMENTATION_PROGRESS.md` for completed work, test results and known limitations.
