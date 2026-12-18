import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2, CalendarCog, Tags, Sparkles, HelpCircle, ScrollText, Timer, Car, Inbox, Plus, Trash2, ArrowUp, ArrowDown, Save, Mail,
} from 'lucide-react';
import {
  PageHeader, Panel, Button, Field, Input, Textarea, Select, Checkbox, Notice, DemoNotice, EmptyState, Badge, VehicleStatusBadge, useToast,
} from '../../components/ui';
import { useDB, useCurrentUser, useAction, useTitle } from '../../hooks/useData';
import { updateSettings, hasPermission } from '../../services/settings';
import { saveVehicle, vehicleName, categoryLabel } from '../../services/fleet';
import { actorOf, uid } from '../../services/core';
import { PHOTOS, photoUrl } from '../../assets/media';
import { formatDateTime } from '../../utils/time';
import { VehicleImg, slugify } from './ops/shared';
import './ops/admin-ops.css';

const SECTIONS = [
  { id: 'company', label: 'Company contact', icon: Building2 },
  { id: 'booking', label: 'Booking options', icon: CalendarCog },
  { id: 'categories', label: 'Vehicle categories', icon: Tags },
  { id: 'services', label: 'Services', icon: Sparkles },
  { id: 'faqs', label: 'FAQs', icon: HelpCircle },
  { id: 'policies', label: 'Policies', icon: ScrollText },
  { id: 'punctuality', label: 'Punctuality', icon: Timer },
  { id: 'showcase', label: 'Public fleet showcase', icon: Car },
  { id: 'enquiries', label: 'Website enquiries', icon: Inbox },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_RE = /^https?:\/\/\S+\.\S+$/i;
const clone = (x) => JSON.parse(JSON.stringify(x));

/** Hook for a section form: local draft + save via updateSettings with toast. */
function useSection(pick, summary) {
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const initial = useMemo(() => clone(pick(db.settings)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [run, { loading, error }] = useAction((patch) => updateSettings(patch, actorOf(user), summary), {
    success: `${summary.replace(/^Updated /, '').replace(/^./, (c) => c.toUpperCase())} saved`, toast,
    onDone: () => setSaved(clone(draft)),
  });
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  return { db, draft, setDraft, run, loading, error, dirty, reset: () => setDraft(clone(saved)) };
}

function SectionForm({ title, intro, children, onSubmit, loading, dirty, reset, canEdit, error, footerNote }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} noValidate>
      <Panel
        title={title}
        footer={canEdit && (
          <div className="row-between">
            <span className="xs muted">{dirty ? 'Unsaved changes' : footerNote || 'Changes apply to the public website immediately after saving.'}</span>
            <div className="cluster">
              {dirty && <Button variant="ghost" size="sm" onClick={reset}>Discard</Button>}
              <Button type="submit" variant="primary" size="sm" icon={Save} loading={loading} disabled={!dirty}>Save</Button>
            </div>
          </div>
        )}
      >
        <fieldset disabled={!canEdit} className="ao-fieldset stack">
          {intro && <p className="small muted mb-0">{intro}</p>}
          {error && <Notice tone="danger">{error}</Notice>}
          {children}
        </fieldset>
      </Panel>
    </form>
  );
}

export default function AdminSettings() {
  useTitle('Website & booking settings');
  const db = useDB();
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const section = SECTIONS.some((s) => s.id === params.get('section')) ? params.get('section') : 'company';
  const go = (id) => setParams({ section: id }, { replace: true });
  const canEdit = hasPermission(db, user, 'settings.content');
  const props = { canEdit };

  return (
    <div className="stack-lg">
      <PageHeader title="Website & booking settings" subtitle="Editable demo content for the Rentel Rexx public website and booking form." />
      {!canEdit && <Notice tone="warn">Your role can view these settings but not change them.</Notice>}
      <div className="ao-settings">
        <nav className="ao-subnav" aria-label="Settings sections">
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" className="ao-subnav-item" aria-current={section === s.id ? 'page' : undefined} onClick={() => go(s.id)}>
              <s.icon aria-hidden="true" /> {s.label}
              {s.id === 'enquiries' && db.contactMessages.length > 0 && <span className="ao-count">{db.contactMessages.length}</span>}
            </button>
          ))}
        </nav>
        <div className="ao-settings-body stack-lg">
          {section === 'company' && <CompanySection {...props} />}
          {section === 'booking' && <BookingSection {...props} />}
          {section === 'categories' && <CategoriesSection {...props} />}
          {section === 'services' && <ServicesSection {...props} />}
          {section === 'faqs' && <FaqSection {...props} />}
          {section === 'policies' && <PoliciesSection {...props} />}
          {section === 'punctuality' && <PunctualitySection {...props} />}
          {section === 'showcase' && <ShowcaseSection {...props} />}
          {section === 'enquiries' && <EnquiriesSection />}
          <DemoNotice>Settings are demo content stored in this browser. Replace sample wording with details confirmed by Rentel Rexx before launch.</DemoNotice>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Company
function CompanySection({ canEdit }) {
  const s = useSection((st) => st.company, 'Updated company contact information');
  const [errs, setErrs] = useState({});
  const c = s.draft;
  const set = (k) => (e) => s.setDraft((d) => ({ ...d, [k]: e.target.value }));
  const setSocial = (k) => (e) => s.setDraft((d) => ({ ...d, social: { ...d.social, [k]: e.target.value } }));
  const submit = () => {
    const e = {};
    if (!c.phone?.trim()) e.phone = 'Enter a phone number.';
    else if (!/^[\d\s()+-]{6,}$/.test(c.phone)) e.phone = 'Use digits, spaces and + ( ) - only.';
    if (!EMAIL_RE.test(c.email || '')) e.email = 'Enter a valid email address.';
    ['instagram', 'linkedin', 'facebook'].forEach((k) => { if (c.social?.[k] && !URL_RE.test(c.social[k])) e[k] = 'Enter a full URL starting with https://'; });
    setErrs(e);
    if (Object.keys(e).length) return;
    s.run({ company: { ...c, name: 'Rentel Rexx' } });
  };
  return (
    <SectionForm title="Company contact information" intro="Shown in the website header, footer and contact page." onSubmit={submit} canEdit={canEdit} {...s}>
      <div className="form-grid">
        <Field label="Company name" hint="Fixed — the brand name is always Rentel Rexx." className="full">
          <Input value="Rentel Rexx" readOnly aria-readonly="true" />
        </Field>
        <Field label="Phone" required error={errs.phone}><Input type="tel" value={c.phone || ''} onChange={set('phone')} /></Field>
        <Field label="Email" required error={errs.email}><Input type="email" value={c.email || ''} onChange={set('email')} /></Field>
        <Field label="Address" className="full"><Input value={c.address || ''} onChange={set('address')} /></Field>
        <Field label="Hours" className="full"><Input value={c.hours || ''} onChange={set('hours')} /></Field>
        <Field label="Service area" className="full"><Textarea rows={3} value={c.serviceArea || ''} onChange={set('serviceArea')} /></Field>
        <Field label="ABN" optional hint="Leave blank until confirmed."><Input value={c.abn || ''} onChange={set('abn')} /></Field>
        <div />
        <Field label="Instagram URL" optional error={errs.instagram}><Input type="url" value={c.social?.instagram || ''} onChange={setSocial('instagram')} placeholder="https://" /></Field>
        <Field label="LinkedIn URL" optional error={errs.linkedin}><Input type="url" value={c.social?.linkedin || ''} onChange={setSocial('linkedin')} placeholder="https://" /></Field>
        <Field label="Facebook URL" optional error={errs.facebook}><Input type="url" value={c.social?.facebook || ''} onChange={setSocial('facebook')} placeholder="https://" /></Field>
      </div>
    </SectionForm>
  );
}

// ---------------------------------------------------------------- Booking options
function BookingSection({ canEdit }) {
  const s = useSection((st) => ({
    bookingTypes: st.bookingTypes, bookingTypesConfirmed: st.bookingTypesConfirmed, hourlyLimits: st.hourlyLimits,
    minimumNoticeHours: st.minimumNoticeHours, extras: st.extras, airports: st.airports,
  }), 'Updated booking options');
  const [errs, setErrs] = useState({});
  const d = s.draft;
  const patch = (fn) => s.setDraft((x) => { const n = clone(x); fn(n); return n; });

  const submit = () => {
    const e = {};
    if (!d.bookingTypes.some((t) => t.enabled)) e.types = 'Keep at least one booking type enabled.';
    d.bookingTypes.forEach((t, i) => { if (!t.label.trim()) e[`type${i}`] = 'Enter a label.'; });
    const min = Number(d.hourlyLimits.min); const max = Number(d.hourlyLimits.max);
    if (!(min >= 1)) e.hmin = 'Minimum must be at least 1 hour.';
    if (!(max >= min)) e.hmax = 'Maximum must be at least the minimum.';
    if (!(Number(d.minimumNoticeHours) >= 0)) e.notice = 'Enter 0 or more hours.';
    d.airports.forEach((a, i) => { if (!a.label.trim()) e[`ap${i}`] = 'Enter the airport name.'; });
    setErrs(e);
    if (Object.keys(e).length) return;
    s.run({
      ...d,
      bookingTypes: d.bookingTypes.map((t) => ({ ...t, label: t.label.trim(), description: t.description.trim() })),
      hourlyLimits: { ...d.hourlyLimits, min, max },
      minimumNoticeHours: Number(d.minimumNoticeHours),
      airports: d.airports.map((a) => ({ ...a, label: a.label.trim(), terminals: a.terminals.map((t) => t.trim()).filter(Boolean) })),
    });
  };

  const EXTRAS = { childSeats: 'Child seat requests', accessibility: 'Accessibility requirements', stops: 'Additional stops', preferredContact: 'Preferred contact method' };
  return (
    <SectionForm title="Booking options" intro="Controls what customers can choose on the Book a Ride form." onSubmit={submit} canEdit={canEdit} {...s}>
      <div className="stack-sm">
        <h3 className="ao-h3">Booking types</h3>
        {errs.types && <Notice tone="danger">{errs.types}</Notice>}
        {d.bookingTypes.map((t, i) => (
          <div key={t.id} className="ao-edit-row">
            <Checkbox label={<span className="strong">Enabled</span>} checked={t.enabled} onChange={(e) => patch((n) => { n.bookingTypes[i].enabled = e.target.checked; })} aria-label={`Enable ${t.label}`} />
            <Field label="Label" error={errs[`type${i}`]}><Input value={t.label} onChange={(e) => patch((n) => { n.bookingTypes[i].label = e.target.value; })} /></Field>
            <Field label="Description"><Input value={t.description} onChange={(e) => patch((n) => { n.bookingTypes[i].description = e.target.value; })} /></Field>
          </div>
        ))}
        <Checkbox label="Booking types have been confirmed by Rentel Rexx (removes the “to be confirmed” note on the website)" checked={!!d.bookingTypesConfirmed}
          onChange={(e) => patch((n) => { n.bookingTypesConfirmed = e.target.checked; })} />
      </div>

      <div className="stack-sm">
        <h3 className="ao-h3">Hourly hire & notice</h3>
        <div className="form-grid">
          <Field label="Minimum hours" error={errs.hmin}><Input type="number" min={1} max={24} value={d.hourlyLimits.min} onChange={(e) => patch((n) => { n.hourlyLimits.min = e.target.value; })} /></Field>
          <Field label="Maximum hours" error={errs.hmax}><Input type="number" min={1} max={24} value={d.hourlyLimits.max} onChange={(e) => patch((n) => { n.hourlyLimits.max = e.target.value; })} /></Field>
          <div className="full"><Checkbox label="Hourly limits confirmed by Rentel Rexx" checked={!!d.hourlyLimits.confirmed} onChange={(e) => patch((n) => { n.hourlyLimits.confirmed = e.target.checked; })} /></div>
          <Field label="Minimum notice (hours)" error={errs.notice} hint="Earliest pickup a customer can request, from now."><Input type="number" min={0} max={168} value={d.minimumNoticeHours} onChange={(e) => patch((n) => { n.minimumNoticeHours = e.target.value; })} /></Field>
        </div>
      </div>

      <div className="stack-sm">
        <h3 className="ao-h3">Optional extras on the form</h3>
        <div className="grid-2">
          {Object.entries(EXTRAS).map(([k, label]) => (
            <Checkbox key={k} label={label} checked={!!d.extras[k]} onChange={(e) => patch((n) => { n.extras[k] = e.target.checked; })} />
          ))}
        </div>
      </div>

      <div className="stack-sm">
        <h3 className="ao-h3">Airports & terminals</h3>
        {d.airports.map((a, i) => (
          <div key={a.id} className="ao-card-edit">
            <div className="form-grid">
              <Field label="Airport name" error={errs[`ap${i}`]}><Input value={a.label} onChange={(e) => patch((n) => { n.airports[i].label = e.target.value; })} /></Field>
              <Field label="Code"><Input value={a.id} readOnly aria-readonly="true" /></Field>
              <Field label="Terminals" hint="One per line." className="full">
                <Textarea rows={3} value={a.terminals.join('\n')} onChange={(e) => patch((n) => { n.airports[i].terminals = e.target.value.split('\n'); })} />
              </Field>
            </div>
            <div className="text-right"><Button size="sm" variant="danger" icon={Trash2} disabled={d.airports.length <= 1} onClick={() => patch((n) => { n.airports.splice(i, 1); })}>Remove airport</Button></div>
          </div>
        ))}
        <AddAirport existing={d.airports.map((a) => a.id)} onAdd={(ap) => patch((n) => { n.airports.push(ap); })} />
      </div>
    </SectionForm>
  );
}

function AddAirport({ existing, onAdd }) {
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');
  const [err, setErr] = useState('');
  const add = () => {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(c)) return setErr('Enter a three-letter airport code.');
    if (existing.includes(c)) return setErr('That airport is already listed.');
    if (!label.trim()) return setErr('Enter the airport name.');
    onAdd({ id: c, label: label.trim(), terminals: ['Main terminal'] });
    setCode(''); setLabel(''); setErr('');
    return undefined;
  };
  return (
    <div className="ao-inline-add">
      <Field label="New airport code" error={err}><Input value={code} maxLength={3} onChange={(e) => setCode(e.target.value)} placeholder="e.g. AVV" /></Field>
      <Field label="Name"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Airport name" /></Field>
      <Button icon={Plus} onClick={add}>Add airport</Button>
    </div>
  );
}

// ---------------------------------------------------------------- Vehicle categories
function CategoriesSection({ canEdit }) {
  const s = useSection((st) => st.vehicleCategories, 'Updated vehicle categories');
  const [newLabel, setNewLabel] = useState('');
  const [errs, setErrs] = useState({});
  const usage = (id) => ({
    vehicles: s.db.vehicles.filter((v) => v.category === id).length,
    bookings: s.db.bookings.filter((b) => b.vehicleCategory === id).length,
  });
  const add = () => {
    const label = newLabel.trim();
    if (!label) return setErrs({ add: 'Enter a category name.' });
    if (s.draft.some((c) => c.label.toLowerCase() === label.toLowerCase())) return setErrs({ add: 'That category already exists.' });
    let id = slugify(label) || uid('cat');
    while (s.draft.some((c) => c.id === id)) id = `${id}_2`;
    s.setDraft((d) => [...d, { id, label }]);
    setNewLabel(''); setErrs({});
    return undefined;
  };
  const submit = () => {
    const e = {};
    s.draft.forEach((c, i) => { if (!c.label.trim()) e[i] = 'Enter a name.'; });
    if (!s.draft.length) e.add = 'Keep at least one category.';
    setErrs(e);
    if (Object.keys(e).length) return;
    s.run({ vehicleCategories: s.draft.map((c) => ({ ...c, label: c.label.trim() })) });
  };
  return (
    <SectionForm title="Vehicle categories" intro="Used on the booking form, fleet page and vehicle records. Categories in use cannot be removed." onSubmit={submit} canEdit={canEdit} {...s}>
      <ul className="ao-rows">
        {s.draft.map((c, i) => {
          const u = usage(c.id);
          const inUse = u.vehicles + u.bookings > 0;
          return (
            <li key={c.id} className="ao-edit-row two">
              <Field label="Category name" error={errs[i]}>
                <Input value={c.label} onChange={(e) => s.setDraft((d) => d.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              </Field>
              <div className="stack-sm ao-row-aside">
                <span className="xs muted">{u.vehicles} vehicle{u.vehicles === 1 ? '' : 's'} · {u.bookings} booking{u.bookings === 1 ? '' : 's'}</span>
                <Button size="sm" variant="danger" icon={Trash2} disabled={inUse} title={inUse ? 'In use — reassign vehicles and bookings first' : undefined}
                  onClick={() => s.setDraft((d) => d.filter((_, j) => j !== i))} aria-label={`Remove ${c.label}`}>
                  {inUse ? 'In use' : 'Remove'}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="ao-inline-add">
        <Field label="New category" error={errs.add}><Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="e.g. Luxury Coach" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /></Field>
        <Button icon={Plus} onClick={add}>Add category</Button>
      </div>
    </SectionForm>
  );
}

// ---------------------------------------------------------------- Services
function ServicesSection({ canEdit }) {
  const s = useSection((st) => st.services, 'Updated services content');
  const [errs, setErrs] = useState({});
  const upd = (i, k, v) => s.setDraft((d) => d.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const submit = () => {
    const e = {};
    s.draft.forEach((x, i) => { if (!x.title.trim()) e[`t${i}`] = 'Enter a title.'; if (!x.summary.trim()) e[`s${i}`] = 'Enter a summary.'; });
    setErrs(e);
    if (Object.keys(e).length) return;
    s.run({ services: s.draft.map((x) => ({ ...x, title: x.title.trim(), summary: x.summary.trim(), body: x.body.trim() })) });
  };
  return (
    <SectionForm title="Services" intro="Service cards on the home and services pages." onSubmit={submit} canEdit={canEdit} {...s}>
      {!s.draft.length && <EmptyState title="No services listed">Add a service to show it on the website.</EmptyState>}
      {s.draft.map((x, i) => (
        <div key={x.id} className="ao-card-edit ao-service">
          <img src={photoUrl(x.photoKey, 400)} alt="" className="ao-service-img" loading="lazy" />
          <div className="form-grid">
            <Field label="Title" error={errs[`t${i}`]}><Input value={x.title} onChange={(e) => upd(i, 'title', e.target.value)} /></Field>
            <Field label="Photo">
              <Select value={x.photoKey} onChange={(e) => upd(i, 'photoKey', e.target.value)} options={Object.entries(PHOTOS).map(([k, p]) => ({ value: k, label: p.alt }))} />
            </Field>
            <Field label="Summary" className="full" error={errs[`s${i}`]}><Input value={x.summary} onChange={(e) => upd(i, 'summary', e.target.value)} /></Field>
            <Field label="Body" className="full"><Textarea rows={3} value={x.body} onChange={(e) => upd(i, 'body', e.target.value)} /></Field>
            <div className="full text-right"><Button size="sm" variant="danger" icon={Trash2} onClick={() => s.setDraft((d) => d.filter((_, j) => j !== i))}>Remove service</Button></div>
          </div>
        </div>
      ))}
      <div><Button icon={Plus} onClick={() => s.setDraft((d) => [...d, { id: uid('svc'), title: '', photoKey: 'chauffeur', summary: '', body: '' }])}>Add service</Button></div>
    </SectionForm>
  );
}

// ---------------------------------------------------------------- FAQs
function FaqSection({ canEdit }) {
  const s = useSection((st) => st.faqs, 'Updated FAQs');
  const [errs, setErrs] = useState({});
  const upd = (i, k, v) => s.setDraft((d) => d.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i, dir) => s.setDraft((d) => { const n = [...d]; const j = i + dir; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const submit = () => {
    const e = {};
    s.draft.forEach((x, i) => { if (!x.q.trim()) e[`q${i}`] = 'Enter the question.'; if (!x.a.trim()) e[`a${i}`] = 'Enter the answer.'; });
    setErrs(e);
    if (Object.keys(e).length) return;
    s.run({ faqs: s.draft.map((x) => ({ ...x, q: x.q.trim(), a: x.a.trim() })) });
  };
  return (
    <SectionForm title="Frequently asked questions" intro="Shown on the FAQs page in this order." onSubmit={submit} canEdit={canEdit} {...s}>
      {!s.draft.length && <EmptyState icon={HelpCircle} title="No FAQs yet" />}
      <ol className="ao-faq-list">
        {s.draft.map((x, i) => (
          <li key={x.id} className="ao-card-edit">
            <div className="row-between">
              <span className="eyebrow">Question {i + 1}</span>
              <span className="cluster">
                <Button size="sm" variant="ghost" icon={ArrowUp} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move question ${i + 1} up`} />
                <Button size="sm" variant="ghost" icon={ArrowDown} disabled={i === s.draft.length - 1} onClick={() => move(i, 1)} aria-label={`Move question ${i + 1} down`} />
                <Button size="sm" variant="danger" icon={Trash2} onClick={() => s.setDraft((d) => d.filter((_, j) => j !== i))} aria-label={`Remove question ${i + 1}`} />
              </span>
            </div>
            <Field label="Question" error={errs[`q${i}`]}><Input value={x.q} onChange={(e) => upd(i, 'q', e.target.value)} /></Field>
            <Field label="Answer" error={errs[`a${i}`]}><Textarea rows={3} value={x.a} onChange={(e) => upd(i, 'a', e.target.value)} /></Field>
          </li>
        ))}
      </ol>
      <div><Button icon={Plus} onClick={() => s.setDraft((d) => [...d, { id: uid('faq'), q: '', a: '' }])}>Add question</Button></div>
    </SectionForm>
  );
}

// ---------------------------------------------------------------- Policies
function PoliciesSection({ canEdit }) {
  const s = useSection((st) => st.policies, 'Updated policies');
  const LABELS = { booking: 'Booking policy', cancellation: 'Cancellation policy', privacy: 'Privacy notice' };
  return (
    <SectionForm title="Policies" onSubmit={() => s.run({ policies: s.draft })} canEdit={canEdit} {...s}>
      <Notice tone="warn">Keep the “SAMPLE WORDING” label until Rentel Rexx supplies final, approved policy text. Nothing here is legal advice.</Notice>
      {Object.entries(LABELS).map(([k, label]) => {
        const sample = /SAMPLE WORDING/i.test(s.draft[k] || '');
        return (
          <Field key={k} label={<span className="row" style={{ gap: 8, display: 'inline-flex' }}>{label} {sample ? <Badge tone="gold" noDot>Sample wording</Badge> : <Badge tone="warn">No sample label</Badge>}</span>}
            hint={sample ? undefined : 'Only remove the sample label once Rentel Rexx has approved this wording.'}>
            <Textarea rows={5} value={s.draft[k] || ''} onChange={(e) => s.setDraft((d) => ({ ...d, [k]: e.target.value }))} />
          </Field>
        );
      })}
    </SectionForm>
  );
}

// ---------------------------------------------------------------- Punctuality
function PunctualitySection({ canEdit }) {
  const s = useSection((st) => ({ gracePeriodMinutes: st.gracePeriodMinutes }), 'Updated punctuality grace period');
  const [err, setErr] = useState('');
  const submit = () => {
    const n = Number(s.draft.gracePeriodMinutes);
    if (!(Number.isInteger(n) && n >= 0 && n <= 60)) return setErr('Enter a whole number of minutes between 0 and 60.');
    setErr('');
    s.run({ gracePeriodMinutes: n });
    return undefined;
  };
  return (
    <SectionForm title="Punctuality grace period" onSubmit={submit} canEdit={canEdit} {...s}
      intro="A driver arriving at the pickup within this many minutes after the booked time counts as on time. Arrivals before the booked time count as early.">
      <div className="form-grid">
        <Field label="Grace period (minutes)" error={err}>
          <Input type="number" min={0} max={60} step={1} value={s.draft.gracePeriodMinutes} onChange={(e) => s.setDraft({ gracePeriodMinutes: e.target.value })} />
        </Field>
      </div>
      <p className="xs muted mb-0">Used by reports, operations dashboards and booking detail screens. Arrival times are driver-entered in this demo.</p>
    </SectionForm>
  );
}

// ---------------------------------------------------------------- Showcase
function ShowcaseSection({ canEdit }) {
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [run] = useAction((v) => saveVehicle({ ...v, showOnWebsite: !v.showOnWebsite }, actorOf(user)), {
    toast, success: (v) => `${v.registration} ${v.showOnWebsite ? 'now shown on' : 'hidden from'} the website`,
  });
  const toggle = async (v) => { setBusy(v.id); await run(v); setBusy(''); };
  const shown = db.vehicles.filter((v) => v.showOnWebsite).length;
  return (
    <Panel title="Public fleet showcase" actions={<Button size="sm" variant="ghost" to="/fleet">View fleet page</Button>}>
      <div className="stack">
        <p className="small muted mb-0">Choose which vehicles appear on the public fleet page. {shown} of {db.vehicles.length} shown. Changes save immediately.</p>
        {!db.vehicles.length ? <EmptyState icon={Car} title="No vehicles in the fleet" action={<Button to="/admin/fleet?new=1" variant="primary">Add vehicle</Button>} /> : (
          <ul className="ao-showcase">
            {db.vehicles.map((v) => (
              <li key={v.id}>
                <VehicleImg vehicle={v} w={240} className="ao-thumb" alt="" />
                <div className="flex-1">
                  <Link to={`/admin/fleet/${v.id}`} className="strong small ao-link">{v.registration}</Link>
                  <div className="xs muted">{vehicleName(v)} · {categoryLabel(db, v.category)}</div>
                  {v.showOnWebsite && (v.status === 'inactive' || v.status === 'in_service') && <div className="xs" style={{ color: 'var(--warn)' }}>Shown publicly while {v.status === 'inactive' ? 'inactive' : 'in service'}.</div>}
                </div>
                <VehicleStatusBadge value={v.status} />
                <label className="ao-switch">
                  <input type="checkbox" role="switch" checked={!!v.showOnWebsite} disabled={!canEdit || busy === v.id} onChange={() => toggle(v)} aria-label={`Show ${v.registration} on website`} />
                  <span aria-hidden="true" />
                  <span className="xs">{v.showOnWebsite ? 'Shown' : 'Hidden'}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------- Enquiries
function EnquiriesSection() {
  const db = useDB();
  const msgs = db.contactMessages || [];
  return (
    <Panel title="Website enquiries (demo)">
      <div className="stack">
        <p className="small muted mb-0">Messages sent from the public contact form in this browser. Read-only demo inbox — real enquiries would go to Rentel Rexx’s email or CRM.</p>
        {!msgs.length ? (
          <EmptyState icon={Mail} title="No enquiries yet">Submit the contact form on the public website to see a demo enquiry here.</EmptyState>
        ) : (
          <ul className="ao-enquiries">
            {msgs.map((m) => (
              <li key={m.id}>
                <div className="row-between">
                  <strong className="small">{m.subject || 'General enquiry'}</strong>
                  <span className="xs muted">{formatDateTime(m.at)}</span>
                </div>
                <div className="xs muted">{m.name} · {m.email}{m.phone ? ` · ${m.phone}` : ''}</div>
                <p className="small mb-0 mt-2 ao-pre">{m.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
