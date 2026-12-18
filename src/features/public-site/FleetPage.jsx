import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Users, CarFront } from 'lucide-react';
import { Button, EmptyState, Notice } from '../../components/ui';
import { useDB, useTitle } from '../../hooks/useData';
import { categoryLabel, vehicleName } from '../../services/fleet';
import { PageHero, Reveal, VehicleImage, CtaBand, publicVehicles } from './shared';

export default function FleetPage() {
  useTitle('Our Fleet');
  const db = useDB();
  const all = useMemo(() => publicVehicles(db), [db]);
  const [category, setCategory] = useState('');
  const [minPax, setMinPax] = useState(0);
  const maxPax = Math.max(1, ...all.map((v) => v.passengers));
  const paxOptions = [0, ...Array.from({ length: maxPax }, (_, i) => i + 1).filter((n) => n === 1 || n % 2 === 0 || n === maxPax)];
  const categories = db.settings.vehicleCategories.filter((c) => all.some((v) => v.category === c.id));

  const list = all.filter((v) => (!category || v.category === category) && v.passengers >= minPax);
  const reset = () => { setCategory(''); setMinPax(0); };

  return (
    <>
      <PageHero
        eyebrow="Our fleet"
        title="Vehicles for every kind of journey"
        intro="Choose a preferred vehicle when you book, or ask for any vehicle in a category. Listings and photos are samples until Rentel Rexx confirms its fleet."
        photoKey="sedanNight"
      />
      <section className="pub-section pub-section-tight">
        <div className="container">
          <form className="pub-filter" onSubmit={(e) => e.preventDefault()} aria-label="Filter vehicles">
            <fieldset className="pub-filter-group">
              <legend>Category</legend>
              <div className="segmented">
                <label><input type="radio" name="fleet-cat" checked={!category} onChange={() => setCategory('')} /> All</label>
                {categories.map((c) => (
                  <label key={c.id}><input type="radio" name="fleet-cat" checked={category === c.id} onChange={() => setCategory(c.id)} /> {c.label}</label>
                ))}
              </div>
            </fieldset>
            <div className="field pub-filter-pax">
              <label className="label" htmlFor="fleet-pax">Minimum passengers</label>
              <select id="fleet-pax" className="select" value={minPax} onChange={(e) => setMinPax(Number(e.target.value))}>
                {paxOptions.map((n) => <option key={n} value={n}>{n === 0 ? 'Any' : `${n}+ passengers`}</option>)}
              </select>
            </div>
          </form>
          <p className="small muted" aria-live="polite">{list.length} {list.length === 1 ? 'vehicle' : 'vehicles'} shown</p>

          {list.length === 0 ? (
            <div className="pub-empty">
              <EmptyState icon={CarFront} title="No vehicles match these filters" action={<Button variant="outline" onClick={reset}>Clear filters</Button>}>
                Try another category or fewer passengers — or tell us about your group in a booking request and the team will advise.
              </EmptyState>
            </div>
          ) : (
            <div className="pub-fleet-list">
              {list.map((v, i) => (
                <Reveal as="article" key={v.id} className="pub-fleet-item" delay={(i % 2) * 60}>
                  <div className="pub-fleet-item-img"><VehicleImage vehicle={v} w={900} eager={i < 2} /></div>
                  <div className="pub-fleet-item-body">
                    <p className="eyebrow">{categoryLabel(db, v.category)}</p>
                    <h2>{vehicleName(v)}</h2>
                    <p className="muted">{v.description}</p>
                    <ul className="pub-vehicle-specs is-dark">
                      <li><Users aria-hidden="true" /> Up to {v.passengers} passengers</li>
                      <li><Briefcase aria-hidden="true" /> {v.luggage} bags</li>
                    </ul>
                    <Button variant="primary" to={`/book?vehicle=${v.id}`} iconRight={ArrowRight}>
                      Request this vehicle<span className="sr-only"> — {vehicleName(v)}</span>
                    </Button>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
          <Notice tone="gold" className="mt-8">
            Vehicle make, model and capacity shown are sample listings. Final fleet details, photography and availability are
            confirmed by Rentel Rexx with each booking. <Link to="/faqs" className="pub-inline-link">Read the FAQs</Link>.
          </Notice>
        </div>
      </section>
      <CtaBand title="Found the right vehicle?" photoKey="interior" />
    </>
  );
}
