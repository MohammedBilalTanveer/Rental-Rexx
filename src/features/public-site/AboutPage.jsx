import { Button, Notice } from '../../components/ui';
import { useDB, useTitle } from '../../hooks/useData';
import { PageHero, Reveal, Photo, CtaBand } from './shared';
import { APPROACH } from './content';

const VALUES = [
  ['Care', 'Treat every passenger, and every request, with attention to detail.'],
  ['Reliability', 'Plan journeys properly and keep customers informed along the way.'],
  ['Discretion', 'Respect the privacy of every passenger, whether travelling for business or pleasure.'],
  ['Clarity', 'Confirm the details — including fare — directly with customers before they travel.'],
];

export default function AboutPage() {
  useTitle('About');
  const db = useDB();
  return (
    <>
      <PageHero eyebrow="About" title="About Rentel Rexx" intro="A Melbourne chauffeur-driven car service built around careful planning and personal confirmation." photoKey="melbourneTram" />

      <section className="pub-section" aria-labelledby="about-intro">
        <div className="container pub-feature-split">
          <div>
            <p className="eyebrow">Our story</p>
            <h2 id="about-intro">Introducing Rentel Rexx</h2>
            <Notice tone="gold" className="mb-6">Placeholder copy — the company introduction is to be supplied by Rentel Rexx.</Notice>
            <p className="pub-lede">
              Rentel Rexx provides chauffeur-driven vehicles for travel across Melbourne, from airport transfers and corporate
              travel to hourly hire and special occasions.
            </p>
            <p>
              This section will tell the Rentel Rexx story in the company's own words — who the team is, how the business
              began and what guides the way it looks after passengers. Final wording, history and team details are to be
              supplied by Rentel Rexx.
            </p>
            <p className="muted small">Service area: {db.settings.company.serviceArea}</p>
          </div>
          <Reveal className="pub-feature-media">
            <Photo k="skyline" w={1100} className="pub-feature-img" />
          </Reveal>
        </div>
      </section>

      <section className="pub-section pub-dark" aria-labelledby="about-values">
        <div className="container">
          <p className="eyebrow">Values</p>
          <h2 id="about-values">What we hold ourselves to</h2>
          <dl className="pub-values">
            {VALUES.map(([t, d], i) => (
              <Reveal key={t} className="pub-value" delay={i * 60}>
                <dt>{t}</dt>
                <dd>{d}</dd>
              </Reveal>
            ))}
          </dl>
          <p className="small pub-on-dark-muted mt-6">Values shown are sample wording to be confirmed by Rentel Rexx.</p>
        </div>
      </section>

      <section className="pub-section" aria-labelledby="about-approach">
        <div className="container pub-narrow">
          <p className="eyebrow">Our approach</p>
          <h2 id="about-approach">How every booking is handled</h2>
          <ul className="pub-approach">
            {APPROACH.map((a) => (
              <li key={a.title}><h3>{a.title}</h3><p>{a.text}</p></li>
            ))}
          </ul>
          <div className="cluster mt-6">
            <Button variant="gold" to="/book">Book a Ride</Button>
            <Button variant="outline" to="/contact">Contact us</Button>
          </div>
        </div>
      </section>
      <CtaBand photoKey="doorOpen" />
    </>
  );
}
