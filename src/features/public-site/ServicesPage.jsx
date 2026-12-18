import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui';
import { useDB, useTitle } from '../../hooks/useData';
import { PageHero, Photo, Reveal, CtaBand } from './shared';
import { serviceBookingType } from './content';

const DETAILS = {
  airport: ['Arrivals and departures for Melbourne Airport (and Avalon where offered)', 'Flight number captured with your request', 'Terminal and meeting point confirmed before the trip'],
  corporate: ['Single transfers or a chauffeur for the day', 'Multiple pickups for teams and visiting guests', 'Booking details confirmed per request'],
  hourly: ['A vehicle and chauffeur on standby', 'Several appointments across Melbourne in one booking', 'Hire limits shown on the booking form'],
  events: ['Weddings, galas, dinners and celebrations', 'Share timings and guest numbers in your request', 'Arrangements confirmed by the Rentel Rexx team'],
};

export default function ServicesPage() {
  useTitle('Services');
  const db = useDB();
  const services = db.settings.services || [];
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Chauffeur services in Melbourne"
        intro="Every service starts with a booking request. The Rentel Rexx team then confirms timing, vehicle, chauffeur and fare with you."
        photoKey="chauffeur"
      >
        <nav className="pub-anchor-nav" aria-label="Services on this page">
          {services.map((s) => <a key={s.id} href={`#${s.id}`}>{s.title}</a>)}
        </nav>
      </PageHero>

      {services.map((s, i) => (
        <section key={s.id} id={s.id} className={`pub-section pub-service-detail ${i % 2 ? 'is-flipped pub-ivory' : ''}`} aria-labelledby={`svc-${s.id}`}>
          <div className="container pub-service-detail-grid">
            <Reveal className="pub-service-detail-media">
              <Photo k={s.photoKey} w={1200} eager={i === 0} />
            </Reveal>
            <div className="pub-service-detail-body">
              <p className="eyebrow">{String(i + 1).padStart(2, '0')} · Service</p>
              <h2 id={`svc-${s.id}`}>{s.title}</h2>
              <p className="pub-lede">{s.summary}</p>
              <p>{s.body}</p>
              {DETAILS[s.id] && (
                <ul className="pub-ticks">
                  {DETAILS[s.id].map((d) => <li key={d}>{d}</li>)}
                </ul>
              )}
              <div className="cluster mt-6">
                <Button variant="gold" to={`/book?type=${serviceBookingType(db.settings, s.id)}`} iconRight={ArrowRight}>
                  Request {s.title.toLowerCase()}
                </Button>
                <Link to="/contact" className="pub-link-muted">Ask a question</Link>
              </div>
            </div>
          </div>
        </section>
      ))}

      <section className="pub-section pub-section-tight">
        <div className="container">
          <p className="pub-note">
            Pricing is not shown online. Every fare is confirmed by Rentel Rexx when your request is reviewed. Service
            details on this page are sample wording pending Rentel Rexx's approved descriptions.
          </p>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
