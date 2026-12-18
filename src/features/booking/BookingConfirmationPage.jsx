import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Copy, Check, SearchX, Clock, PhoneCall, UserCheck, BellRing, Mail } from 'lucide-react';
import { Button, KV, Notice, Panel, Badge, EmptyState } from '../../components/ui';
import { JourneySummary, PassengerSummary, bookingTypeLabel } from '../../components/ops';
import { useDB, useCurrentUser, useTitle } from '../../hooks/useData';
import { getBooking } from '../../services/bookings';
import { formatDate, formatTime, formatDateTime } from '../../utils/time';
import { CONTACT_METHODS } from '../../data/constants';
import './booking.css';

const NEXT = [
  { icon: Clock, title: 'Request received', text: 'Your request is in the Rentel Rexx queue, awaiting review.' },
  { icon: PhoneCall, title: 'Details confirmed with you', text: 'The team checks availability and confirms timing, vehicle and fare using your preferred contact method.' },
  { icon: UserCheck, title: 'Chauffeur assigned', text: 'Once confirmed, a chauffeur and vehicle are assigned to your booking.' },
  { icon: BellRing, title: 'Trip updates', text: 'Signed-in customers can follow status updates in their account.' },
];

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };
  return (
    <>
      <Button variant="outline-light" size="sm" icon={copied ? Check : Copy} onClick={copy}>
        {copied ? 'Copied' : 'Copy reference'}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">{copied ? 'Reference copied to clipboard' : ''}</span>
    </>
  );
}

function EmailPreview({ booking: b, db }) {
  const first = (b.customer?.name || '').split(' ')[0] || 'there';
  const company = db.settings.company;
  return (
    <section className="bk-email" aria-labelledby="bk-email-title">
      <div className="bk-email-label">
        <Mail aria-hidden="true" />
        <h2 id="bk-email-title">Example confirmation email</h2>
        <Badge tone="warn">Demo template — not sent</Badge>
      </div>
      <div className="bk-email-frame">
        <dl className="bk-email-meta">
          <div><dt>From</dt><dd>Rentel Rexx &lt;{company.email}&gt;</dd></div>
          <div><dt>To</dt><dd>{b.customer?.email}</dd></div>
          <div><dt>Subject</dt><dd>We've received your booking request {b.reference}</dd></div>
        </dl>
        <div className="bk-email-body">
          <div className="bk-email-brand">
            <span className="bk-email-mark" aria-hidden="true">RR</span>
            <span>Rentel Rexx</span>
          </div>
          <p>Dear {first},</p>
          <p>
            Thank you for choosing Rentel Rexx. We have received your booking request and our team will review it shortly.
            Your booking is <strong>not yet confirmed</strong> — we will be in touch to confirm the details and fare.
          </p>
          <table className="bk-email-table">
            <tbody>
              <tr><th scope="row">Reference</th><td>{b.reference}</td></tr>
              <tr><th scope="row">Service</th><td>{bookingTypeLabel(db, b.type)}</td></tr>
              <tr><th scope="row">Pickup</th><td>{formatDate(b.pickupAt)}, {formatTime(b.pickupAt)} (Melbourne)</td></tr>
              <tr><th scope="row">From</th><td>{b.pickup.address}</td></tr>
              <tr><th scope="row">To</th><td>{b.dropoff.address || 'As directed during hire'}</td></tr>
              <tr><th scope="row">Passengers</th><td>{b.passengers}</td></tr>
              <tr><th scope="row">Fare</th><td>To be confirmed by Rentel Rexx</td></tr>
            </tbody>
          </table>
          <p>If anything needs changing, simply reply to this email or contact us on {company.phone}.</p>
          <p>Kind regards,<br />The Rentel Rexx team</p>
          <p className="bk-email-foot">Rentel Rexx · Chauffeur-driven travel · Melbourne, Victoria</p>
        </div>
      </div>
      <p className="xs muted">This preview shows how a confirmation email could look. In this demonstration, no email is sent.</p>
    </section>
  );
}

export default function BookingConfirmationPage() {
  const { ref } = useParams();
  const db = useDB();
  const user = useCurrentUser();
  const b = getBooking(db, decodeURIComponent(ref || ''));
  useTitle(b ? `Request ${b.reference} received` : 'Booking not found');

  if (!b) {
    return (
      <section className="bk-page">
        <div className="container bk-notfound">
          <EmptyState icon={SearchX} title="We couldn't find that booking request" action={
            <div className="cluster" style={{ justifyContent: 'center' }}>
              <Button variant="gold" to="/book">Make a booking request</Button>
              <Button variant="outline" to="/contact">Contact us</Button>
            </div>
          }>
            No request matches reference <strong className="mono">{ref}</strong> in this browser. Demo requests are stored
            locally, so they are not available on other devices or after the demo data is reset.
          </EmptyState>
        </div>
      </section>
    );
  }

  const isOwner = user?.role === 'customer' && b.customerId === user.id;
  const signedInCustomer = user?.role === 'customer';

  return (
    <div className="bk-page">
      <section className="bk-confirm-hero">
        <div className="container">
          <CheckCircle2 className="bk-confirm-icon" aria-hidden="true" />
          <p className="eyebrow">Booking request</p>
          <h1>Thank you{b.customer?.name ? `, ${b.customer.name.split(' ')[0]}` : ''}. Your request has been received.</h1>
          <div className="bk-ref">
            <div>
              <span className="bk-ref-label">Your reference</span>
              <span className="bk-ref-code mono">{b.reference}</span>
            </div>
            <CopyButton text={b.reference} />
          </div>
          <p className="bk-confirm-status">
            <span className="bk-status-dot" aria-hidden="true" />
            Request received — awaiting confirmation by Rentel Rexx
          </p>
        </div>
      </section>

      <div className="container bk-confirm-layout">
        <div className="stack-lg">
          <Notice tone="gold" title="Frontend demonstration.">
            This request is saved in this browser only. It has not been sent to Rentel Rexx, and no one will contact you about it.
          </Notice>

          <Panel title="Journey">
            <JourneySummary booking={b} />
          </Panel>
          <Panel title="Vehicle, passengers & requests">
            <PassengerSummary booking={b} />
          </Panel>
          <Panel title="Contact">
            <KV items={[
              ['Name', b.customer?.name],
              ['Email', b.customer?.email],
              ['Mobile', `${b.customer?.countryCode || ''} ${b.customer?.phone || ''}`.trim()],
              ['Preferred contact', CONTACT_METHODS[b.customer?.contactMethod] || '—'],
              ['Submitted', formatDateTime(b.createdAt)],
            ]} />
          </Panel>
          <div className="bk-fare">
            <div>
              <h3>Fare to be confirmed by Rentel Rexx</h3>
              <p>The team confirms your fare when your request is reviewed. Nothing has been charged.</p>
            </div>
          </div>

          <EmailPreview booking={b} db={db} />
        </div>

        <aside className="stack-lg bk-confirm-side">
          <section className="bk-next" aria-labelledby="bk-next-title">
            <h2 id="bk-next-title">What happens next</h2>
            <ol>
              {NEXT.map((n, i) => (
                <li key={n.title} className={i === 0 ? 'is-current' : ''}>
                  <span className="bk-next-icon" aria-hidden="true"><n.icon /></span>
                  <div>
                    <h3>{n.title}{i === 0 && <span className="sr-only"> (current)</span>}</h3>
                    <p>{n.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="bk-account-cta" aria-labelledby="bk-acct-title">
            {signedInCustomer ? (
              <>
                <h2 id="bk-acct-title">Track this request</h2>
                <p>{isOwner ? 'This request has been added to your Rentel Rexx account.' : 'View your requests and updates in your account.'}</p>
                <Button variant="gold" block to={isOwner ? `/account/bookings/${b.id}` : '/account/bookings'}>View in my account</Button>
              </>
            ) : (
              <>
                <h2 id="bk-acct-title">Keep track of your request</h2>
                <p>Create a Rentel Rexx account with the same email to follow status updates and manage future bookings.</p>
                <div className="stack-sm">
                  <Button variant="gold" block to="/register">Create an account to track this request</Button>
                  <Button variant="outline-light" block to="/signin">Sign in</Button>
                </div>
              </>
            )}
          </section>

          <div className="cluster">
            <Button variant="outline" to="/book">Make another request</Button>
            <Link to="/" className="bk-link small">Back to home</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
