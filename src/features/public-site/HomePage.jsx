import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Users, Briefcase, ChevronDown, MessageSquareQuote } from 'lucide-react';
import { Button } from '../../components/ui';
import { useDB, useTitle } from '../../hooks/useData';
import { HERO_IMAGE } from '../../assets/media';
import { categoryLabel, vehicleName } from '../../services/fleet';
import { toDateInput } from '../../utils/time';
import { Reveal, SectionHead, Photo, VehicleImage, FaqAccordion, CtaBand, publicVehicles } from './shared';
import { CoverageMap, COVERAGE_AREAS } from './CoverageMap';
import { serviceBookingType, STEPS, APPROACH } from './content';

function Hero() {
  const db = useDB();
  const navigate = useNavigate();
  const types = db.settings.bookingTypes.filter((t) => t.enabled);
  const [qType, setQType] = useState(types[0]?.id || '');
  const [qDate, setQDate] = useState('');
  const today = toDateInput();

  const quickStart = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (qType) p.set('type', qType);
    if (qDate) p.set('date', qDate);
    navigate(`/book${p.toString() ? `?${p}` : ''}`);
  };

  return (
    <section className="pub-hero" aria-labelledby="hero-title">
      <div className="pub-hero-media">
        <img src={HERO_IMAGE.src} alt="" width="2560" height="1707" fetchpriority="high" decoding="async" />
      </div>
      <div className="pub-hero-overlay" aria-hidden="true" />
      <div className="container pub-hero-inner">
        <div className="pub-hero-copy">
          <p className="eyebrow pub-hero-eyebrow">Chauffeur-driven travel · Melbourne</p>
          <h1 id="hero-title">Comfortable, reliable chauffeured travel across Melbourne.</h1>
          <p className="pub-hero-text">
            From airport arrivals to client meetings and evenings out, Rentel Rexx arranges a professional chauffeur and a
            well-kept vehicle — with every request personally reviewed and confirmed by our team.
          </p>
          <div className="cluster pub-hero-ctas">
            <Button variant="gold" size="lg" to="/book" iconRight={ArrowRight}>Book a Ride</Button>
            <Button variant="outline-light" size="lg" href="#fleet">Explore Our Fleet</Button>
          </div>
        </div>
        <form className="pub-quick" onSubmit={quickStart} aria-label="Start a booking">
          <div className="pub-quick-field">
            <label htmlFor="quick-type">Booking type</label>
            <select id="quick-type" value={qType} onChange={(e) => setQType(e.target.value)}>
              {types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <div className="pub-quick-field">
            <label htmlFor="quick-date">Pickup date</label>
            <input id="quick-date" type="date" min={today} value={qDate} onChange={(e) => setQDate(e.target.value)} />
          </div>
          <Button type="submit" variant="gold" size="lg" className="pub-quick-go" iconRight={ArrowRight}>Continue</Button>
        </form>
      </div>
      <a href="#services" className="pub-hero-scroll" aria-label="Scroll to services"><ChevronDown aria-hidden="true" /></a>
    </section>
  );
}

function Services() {
  const db = useDB();
  const services = db.settings.services || [];
  return (
    <section className="pub-section" id="services" aria-labelledby="services-title">
      <div className="container pub-services">
        <div className="pub-services-intro">
          <SectionHead
            id="services-title"
            eyebrow="Services"
            title="Travel arranged around your day"
            intro="Whether it is a single transfer or a chauffeur on standby for the afternoon, each journey is planned with you and confirmed by the Rentel Rexx team."
          />
          <Button variant="outline" to="/services" iconRight={ArrowRight}>All services</Button>
        </div>
        <ol className="pub-service-list">
          {services.map((s, i) => (
            <Reveal as="li" key={s.id} className="pub-service-row" delay={i * 60}>
              <Photo k={s.photoKey} w={560} className="pub-service-thumb" />
              <div className="pub-service-body">
                <span className="pub-service-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title}</h3>
                <p>{s.summary}</p>
                <div className="pub-service-links">
                  <Link to={`/book?type=${serviceBookingType(db.settings, s.id)}`} className="pub-link">Request this service <ArrowRight aria-hidden="true" /></Link>
                  <Link to={`/services#${s.id}`} className="pub-link-muted">Details<span className="sr-only"> about {s.title}</span></Link>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Fleet() {
  const db = useDB();
  const vehicles = useMemo(() => publicVehicles(db), [db]);
  return (
    <section className="pub-section pub-dark" id="fleet" aria-labelledby="fleet-title">
      <div className="container">
        <div className="pub-split-head">
          <SectionHead
            light
            id="fleet-title"
            eyebrow="Our fleet"
            title="A considered choice of vehicles"
            intro="Executive sedans, premium SUVs and people movers for different journeys and group sizes. Listings shown are samples pending Rentel Rexx's confirmed fleet."
          />
          <Button variant="outline-light" to="/fleet" iconRight={ArrowRight}>View the full fleet</Button>
        </div>
        <div className="pub-fleet-grid">
          {vehicles.map((v, i) => (
            <Reveal as="article" key={v.id} className="pub-vehicle" delay={(i % 3) * 70}>
              <div className="pub-vehicle-img"><VehicleImage vehicle={v} w={800} /></div>
              <div className="pub-vehicle-body">
                <p className="pub-vehicle-cat">{categoryLabel(db, v.category)}</p>
                <h3>{vehicleName(v)}</h3>
                <ul className="pub-vehicle-specs">
                  <li><Users aria-hidden="true" /> Up to {v.passengers} passengers</li>
                  <li><Briefcase aria-hidden="true" /> {v.luggage} bags</li>
                </ul>
                <Link to={`/book?vehicle=${v.id}`} className="pub-link pub-link-light">
                  Request this vehicle <ArrowRight aria-hidden="true" /><span className="sr-only"> — {vehicleName(v)}</span>
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="pub-section pub-ivory" aria-labelledby="how-title">
      <div className="container">
        <SectionHead
          align="center"
          id="how-title"
          eyebrow="How it works"
          title="From request to arrival"
          intro="Booking online sends a request, not an automatic confirmation — so a person checks every detail before your trip."
        />
        <ol className="pub-steps">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} className="pub-step" delay={i * 80}>
              <span className="pub-step-num" aria-hidden="true">{i + 1}</span>
              <s.icon className="pub-step-icon" aria-hidden="true" />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </ol>
        <p className="pub-center mt-6">
          <Link to="/how-it-works" className="pub-link">More about the booking process <ArrowRight aria-hidden="true" /></Link>
        </p>
      </div>
    </section>
  );
}

function WhyChoose() {
  return (
    <section className="pub-section" aria-labelledby="why-title">
      <div className="container pub-feature-split">
        <Reveal className="pub-feature-media">
          <Photo k="chauffeur" w={1100} className="pub-feature-img" />
          <Photo k="interior" w={700} className="pub-feature-img-inset" />
        </Reveal>
        <div>
          <SectionHead id="why-title" eyebrow="Why Rentel Rexx" title="A calm, considered approach to every journey" />
          <ul className="pub-approach">
            {APPROACH.map((a, i) => (
              <Reveal as="li" key={a.title} delay={i * 60}>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Coverage() {
  const db = useDB();
  return (
    <section className="pub-section pub-sand" aria-labelledby="coverage-title">
      <div className="container pub-coverage">
        <div>
          <SectionHead id="coverage-title" eyebrow="Service coverage" title="Across Melbourne and to the airport" intro={db.settings.company.serviceArea} />
          <ul className="pub-area-list" aria-label="Sample service areas">
            {COVERAGE_AREAS.map((a) => <li key={a.key}>{a.name}</li>)}
          </ul>
          <p className="small muted">
            Sample coverage, to be confirmed by Rentel Rexx. Travelling somewhere not listed?{' '}
            <Link to="/contact" className="pub-inline-link">Ask the team</Link>.
          </p>
        </div>
        <Reveal className="pub-map-card">
          <CoverageMap />
        </Reveal>
      </div>
    </section>
  );
}

function Feedback() {
  return (
    <section className="pub-section pub-feedback" aria-labelledby="feedback-title">
      <div className="container">
        <Reveal className="pub-feedback-inner">
          <MessageSquareQuote className="pub-feedback-icon" aria-hidden="true" />
          <p className="eyebrow">Customer feedback</p>
          <h2 id="feedback-title">Service quality, reviewed after every trip</h2>
          <p className="pub-lede">
            After each journey, customers can rate their trip from their account and the Rentel Rexx team reviews every
            response. Feedback from Rentel Rexx customers will appear here once approved.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function Faqs() {
  const db = useDB();
  return (
    <section className="pub-section pub-ivory" aria-labelledby="faq-title">
      <div className="container pub-faq-split">
        <div>
          <SectionHead id="faq-title" eyebrow="FAQs" title="Questions, answered" intro="The essentials about booking a Rentel Rexx chauffeur. Can't find what you need?" />
          <div className="cluster">
            <Button variant="outline" to="/faqs">All FAQs</Button>
            <Button variant="ghost" to="/contact">Contact us</Button>
          </div>
        </div>
        <FaqAccordion faqs={(db.settings.faqs || []).slice(0, 5)} />
      </div>
    </section>
  );
}

export default function HomePage() {
  useTitle('');
  return (
    <>
      <Hero />
      <Services />
      <Fleet />
      <HowItWorks />
      <WhyChoose />
      <Coverage />
      <Feedback />
      <Faqs />
      <CtaBand title="Your next journey, arranged with care." photoKey="nightRoad" />
    </>
  );
}
