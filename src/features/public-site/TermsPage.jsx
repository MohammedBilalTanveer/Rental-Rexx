import { useDB, useTitle } from '../../hooks/useData';
import { PolicyPage } from './PolicyPage';

export default function TermsPage() {
  useTitle('Terms');
  const db = useDB();
  const p = db.settings.policies || {};
  const sections = [
    { id: 'booking-requests', heading: 'Booking requests', paras: [p.booking] },
    { id: 'pricing', heading: 'Pricing and payment', paras: ['SAMPLE WORDING — Fares are not shown online. The fare for each trip is confirmed by Rentel Rexx when the request is reviewed. Payment terms are to be supplied by Rentel Rexx.'] },
    { id: 'changes-cancellations', heading: 'Changes and cancellations', paras: [p.cancellation] },
    { id: 'passengers-luggage', heading: 'Passengers and luggage', paras: ['SAMPLE WORDING — Passenger numbers and luggage must not exceed the capacity of the confirmed vehicle. Please tell us about child seats, accessibility needs and large items when booking.'] },
    { id: 'waiting-time', heading: 'Waiting time and delays', paras: ['SAMPLE WORDING — Waiting time arrangements, including for airport pickups, are to be confirmed by Rentel Rexx.'] },
    { id: 'demo', heading: 'About this demonstration', paras: ['This website is a frontend demonstration. Booking requests made here are stored in this browser only and are not sent to Rentel Rexx.'] },
  ];
  return <PolicyPage title="Terms of service" intro="The terms that apply to Rentel Rexx bookings — sample wording pending the approved terms." sections={sections} />;
}
