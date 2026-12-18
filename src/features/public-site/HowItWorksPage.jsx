import { Link } from 'react-router-dom';
import { ArrowRight, Info } from 'lucide-react';
import { Button } from '../../components/ui';
import { useTitle } from '../../hooks/useData';
import { PageHero, Reveal, CtaBand, Photo } from './shared';
import { STEPS } from './content';

const DETAIL = [
  ['Journey', 'Choose one-way, return, hourly hire or an airport transfer. Add pickup and drop-off addresses, date and time (Melbourne time), extra stops and pickup instructions. Airport transfers ask for your terminal and flight number.'],
  ['Vehicle & passengers', 'Pick a preferred vehicle or ask for any vehicle in a category, then tell us how many passengers and bags, and whether you need child seats or accessibility support.'],
  ['Your details', 'Share your name, email and mobile, and how you prefer to be contacted. You can book as a guest or sign in to track the request in your account.'],
  ['Review & submit', 'Check every detail on one screen, edit anything you need, then send the request. You receive a booking reference straight away.'],
];

const AFTER = [
  ['Request received', 'Your request appears with Rentel Rexx as "awaiting confirmation". Nothing is charged at this stage.'],
  ['Reviewed by the team', 'The team checks availability, timing and any special requests, and may contact you to clarify details.'],
  ['Confirmed with you', 'Rentel Rexx confirms the booking and fare with you using your preferred contact method.'],
  ['Chauffeur assigned', 'A chauffeur and suitable vehicle are assigned. Signed-in customers can follow status updates in their account.'],
  ['On the day', 'Your chauffeur meets you at the agreed pickup point. After the trip you can share feedback from your account.'],
];

export default function HowItWorksPage() {
  useTitle('How It Works');
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="Booking with Rentel Rexx"
        intro="A short online request, then a real person confirms every detail. Here is what to expect from start to finish."
        photoKey="traveller"
      />

      <section className="pub-section" aria-labelledby="hiw-steps">
        <div className="container">
          <h2 id="hiw-steps" className="sr-only">Overview</h2>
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
        </div>
      </section>

      <section className="pub-section pub-ivory" aria-labelledby="hiw-form">
        <div className="container pub-feature-split is-reverse">
          <div>
            <p className="eyebrow">The booking form</p>
            <h2 id="hiw-form">Four short steps</h2>
            <ol className="pub-numbered">
              {DETAIL.map(([t, d]) => (
                <li key={t}><h3>{t}</h3><p>{d}</p></li>
              ))}
            </ol>
            <Button variant="gold" to="/book" iconRight={ArrowRight}>Start a booking request</Button>
          </div>
          <Reveal className="pub-feature-media">
            <Photo k="interior" w={1100} className="pub-feature-img" />
          </Reveal>
        </div>
      </section>

      <section className="pub-section" aria-labelledby="hiw-after">
        <div className="container pub-narrow">
          <p className="eyebrow">After you submit</p>
          <h2 id="hiw-after">What happens next</h2>
          <ol className="pub-timeline">
            {AFTER.map(([t, d]) => (
              <li key={t}><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
          <aside className="pub-callout" aria-labelledby="hiw-pricing">
            <Info aria-hidden="true" />
            <div>
              <h3 id="hiw-pricing">About pricing</h3>
              <p>
                The website does not calculate fares automatically. Your fare is confirmed by the Rentel Rexx team when your
                request is reviewed, based on the journey, timing and vehicle. Change and cancellation terms will be published
                once confirmed by Rentel Rexx — see the <Link to="/terms" className="pub-inline-link">sample terms</Link>.
              </p>
            </div>
          </aside>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
