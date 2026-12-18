import { Button } from '../../components/ui';
import { useDB, useTitle } from '../../hooks/useData';
import { PageHero, FaqAccordion } from './shared';

export default function FaqPage() {
  useTitle('FAQs');
  const db = useDB();
  return (
    <>
      <PageHero eyebrow="FAQs" title="Frequently asked questions" intro="Answers about booking requests, confirmation, pricing, luggage and more." photoKey="traveller" />
      <section className="pub-section">
        <div className="container pub-narrow">
          <FaqAccordion faqs={db.settings.faqs || []} headingLevel={2} />
          <div className="pub-callout mt-8">
            <div>
              <h2 className="pub-callout-title">Still have a question?</h2>
              <p>The Rentel Rexx team is happy to help with anything not covered here.</p>
              <div className="cluster">
                <Button variant="primary" to="/contact">Contact us</Button>
                <Button variant="outline" to="/book">Book a Ride</Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
