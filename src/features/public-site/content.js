// Shared copy for the Rentel Rexx public website (service-approach statements only — no invented claims).
import { ClipboardList, PhoneCall, UserCheck, BellRing } from 'lucide-react';

/** Booking type that best matches a website service. */
export function serviceBookingType(settings, serviceId) {
  const enabled = settings.bookingTypes.filter((t) => t.enabled).map((t) => t.id);
  const pref = { airport: 'airport', hourly: 'hourly', corporate: 'one_way', events: 'one_way' }[serviceId] || serviceId;
  return enabled.includes(pref) ? pref : enabled[0] || 'one_way';
}

export const STEPS = [
  { icon: ClipboardList, title: 'Submit your request', text: 'Tell us where and when, the vehicle you prefer, and who is travelling. It takes a few minutes.' },
  { icon: PhoneCall, title: 'Rentel Rexx confirms the details', text: 'Our team reviews your request and confirms timing, vehicle and fare with you before anything is locked in.' },
  { icon: UserCheck, title: 'Chauffeur & vehicle assigned', text: 'Once confirmed, a chauffeur and a suitable vehicle are assigned to your booking.' },
  { icon: BellRing, title: 'Updates on your trip', text: 'Follow the status of your request and trip from your account, with updates as it progresses.' },
];

export const APPROACH = [
  { title: 'A person reviews every request', text: 'Your journey details are checked by the Rentel Rexx team before anything is confirmed — no automated guesswork.' },
  { title: 'Clear confirmation before you travel', text: 'Fare, vehicle and chauffeur are confirmed with you directly, so you know exactly what has been arranged.' },
  { title: 'Planned around your timings', text: 'Flight numbers, pickup instructions and extra stops are captured up front so the trip can be planned properly.' },
  { title: 'Comfort and discretion', text: 'Well-presented vehicles and courteous, professional chauffeurs for business and personal travel alike.' },
  { title: 'Kept informed', text: 'Track the status of your request and trip from your Rentel Rexx account as it progresses.' },
];

