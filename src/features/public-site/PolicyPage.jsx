// Shared layout for the sample Privacy and Terms pages.
import { Link } from 'react-router-dom';
import { FileWarning } from 'lucide-react';
import { useDB } from '../../hooks/useData';
import { PageHero } from './shared';

export function PolicyPage({ title, intro, sections }) {
  const db = useDB();
  const company = db.settings.company;
  return (
    <>
      <PageHero eyebrow="Legal" title={title} intro={intro} photoKey="skyline" />
      <section className="pub-section pub-section-tight">
        <div className="container pub-policy">
          <div className="pub-policy-banner" role="note">
            <FileWarning aria-hidden="true" />
            <div>
              <strong>SAMPLE wording.</strong> This page is a placeholder pending Rentel Rexx's approved text. It is not a
              legal document and should not be relied on.
            </div>
          </div>
          <nav className="pub-policy-toc" aria-label="On this page">
            <p className="eyebrow">On this page</p>
            <ol>
              {sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.heading}</a></li>)}
            </ol>
          </nav>
          <article className="pub-policy-body">
            {sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                <h2 id={`${s.id}-h`}>{s.heading}</h2>
                {s.paras.filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
              </section>
            ))}
            <section id="contact-us" aria-labelledby="contact-us-h">
              <h2 id="contact-us-h">Contact</h2>
              <p>
                Questions about this page can be sent to {company.email} (placeholder) or via the{' '}
                <Link to="/contact" className="pub-inline-link">contact form</Link>.
              </p>
            </section>
          </article>
        </div>
      </section>
    </>
  );
}
