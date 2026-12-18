import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ClipboardCheck, RotateCcw } from 'lucide-react';
import {
  PageHeader, Panel, KV, Field, Input, Select, Button, Badge, Avatar, AvailabilityBadge, RoleBadge, Checkbox, Notice, useToast,
} from '../../components/ui';
import { useAction, useNow, useTitle } from '../../hooks/useData';
import { updateOwnProfile } from '../../services/people';
import { signOut } from '../../services/auth';
import { vehicleImage, vehicleName, categoryLabel } from '../../services/fleet';
import { COUNTRY_CODES } from '../../data/constants';
import { formatDate, formatLongDate } from '../../utils/time';
import { useDriverData } from './shared';
import './driver.css';

const DAY = 86400000;
const CHECKLIST = [
  'Vehicle exterior clean and undamaged',
  'Interior clean — seats, floor mats, windows',
  'Water and tissues stocked',
  'Tyres, lights and indicators checked',
  'Fuel / charge sufficient for today’s trips',
  'Phone charged and charger in vehicle',
  'Child seats on board if required today',
  'Professional attire and ID card',
];

/** Expiry badge: expired, expiring within 30 days, or valid. */
function ExpiryBadge({ date, now }) {
  if (!date) return <Badge tone="neutral">No date</Badge>;
  const t = new Date(date).getTime();
  if (t < now) return <Badge tone="danger">Expired</Badge>;
  if (t - now < 30 * DAY) return <Badge tone="warn">Expires soon</Badge>;
  return <Badge tone="ok">Valid</Badge>;
}

export default function DriverProfile() {
  useTitle('Profile & vehicle');
  const now = useNow(60000);
  const navigate = useNavigate();
  const toast = useToast();
  const { db, user, vehicle } = useDriverData(now);
  const [contact, setContact] = useState({ countryCode: user?.countryCode || '+61', phone: user?.phone || '' });
  const [dirty, setDirty] = useState(false);
  const [phoneErr, setPhoneErr] = useState('');
  const [checks, setChecks] = useState(() => CHECKLIST.map(() => false));
  useEffect(() => { if (!dirty && user) setContact({ countryCode: user.countryCode || '+61', phone: user.phone || '' }); }, [user, dirty]);

  const [save, saveState] = useAction(() => updateOwnProfile(user, contact), { toast, success: 'Contact number updated.', onDone: () => setDirty(false) });
  if (!user) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!/^[\d\s()+-]{6,}$/.test(contact.phone)) { setPhoneErr('Enter a valid phone number.'); return; }
    setPhoneErr('');
    save();
  };
  const doSignOut = () => { signOut(); navigate('/staff/signin', { replace: true }); };
  const done = checks.filter(Boolean).length;

  return (
    <div className="drv">
      <PageHeader title="Profile & vehicle" actions={<Button variant="outline" icon={LogOut} onClick={doSignOut}>Sign out</Button>} />

      <Panel>
        <div className="row mb-4" style={{ flexWrap: 'wrap' }}>
          <Avatar name={user.name} size="lg" navy />
          <div className="flex-1">
            <strong style={{ fontSize: 'var(--fs-md)' }}>{user.name}</strong>
            <div className="cluster mt-2"><RoleBadge role={user.role} />{user.availability && <AvailabilityBadge value={user.availability} />}</div>
          </div>
        </div>
        <KV items={[
          ['Employee number', <span key="n" className="mono">{user.employeeNo || '—'}</span>],
          ['Email', user.email],
          ['Driver licence expiry', user.licenceExpiry ? <span key="l" className="cluster">{formatDate(user.licenceExpiry)} <ExpiryBadge date={user.licenceExpiry} now={now} /></span> : '—'],
          user.responsibilities && ['Responsibilities', user.responsibilities],
          ['Team member since', formatLongDate(user.createdAt)],
        ]} />
      </Panel>

      <Panel title="Contact number">
        <form className="form-grid" onSubmit={submit} noValidate>
          <Field label="Country code">
            <Select value={contact.countryCode} onChange={(e) => { setDirty(true); setContact((c) => ({ ...c, countryCode: e.target.value })); }} options={COUNTRY_CODES.map((c) => ({ value: c.code, label: c.label }))} />
          </Field>
          <Field label="Mobile number" required error={phoneErr || saveState.fieldErrors.phone} hint="Shown to operations and to your passengers for assigned trips.">
            <Input type="tel" autoComplete="tel-national" value={contact.phone} onChange={(e) => { setDirty(true); setContact((c) => ({ ...c, phone: e.target.value })); }} />
          </Field>
          <div className="form-actions full">
            <Button type="submit" variant="primary" loading={saveState.loading} disabled={!dirty}>Save number</Button>
          </div>
        </form>
        <p className="xs muted mb-0">Other details are managed by Rentel Rexx administrators.</p>
      </Panel>

      <Panel title="Assigned vehicle">
        {vehicle ? (
          <div className="veh-card">
            <img src={vehicleImage(vehicle, 900)} alt={`${vehicleName(vehicle)} (sample photo)`} loading="lazy" />
            <KV items={[
              ['Model', vehicleName(vehicle)],
              ['Registration', <span key="r" className="mono">{vehicle.registration}</span>],
              ['Category', categoryLabel(db, vehicle.category)],
              ['Capacity', `${vehicle.passengers} passengers · ${vehicle.luggage} bags`],
            ]} />
            <div>
              <h3 className="small strong mb-2">Vehicle documents</h3>
              {vehicle.documents?.length ? (
                <ul className="doc-list">
                  {vehicle.documents.map((d) => (
                    <li key={d.name}>
                      <span>{d.name}</span>
                      <span className="cluster"><span className="small muted">{d.expiresOn ? `Expires ${formatDate(d.expiresOn)}` : 'No expiry recorded'}</span> <ExpiryBadge date={d.expiresOn} now={now} /></span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="small muted mb-0">No documents recorded.</p>
              )}
              <p className="xs muted mt-2 mb-0">Report expired documents or vehicle problems to operations before starting a trip.</p>
            </div>
          </div>
        ) : (
          <p className="muted small mb-0">No vehicle is assigned to you. Operations will allocate a vehicle with each trip.</p>
        )}
      </Panel>

      <Panel
        title={<h2 className="row" style={{ gap: 8 }}><ClipboardCheck size={18} aria-hidden="true" style={{ color: 'var(--gold-600)' }} /> Pre-trip checklist</h2>}
        actions={done > 0 && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setChecks(CHECKLIST.map(() => false))}>Reset</Button>}
      >
        <Notice tone="gold" className="mb-4">Demo checklist — ticks are kept on this screen only and are not saved or sent to Rentel Rexx. Final checklist to be confirmed by Rentel Rexx.</Notice>
        <ul className="checklist">
          {CHECKLIST.map((item, i) => (
            <li key={item}>
              <Checkbox label={item} checked={checks[i]} onChange={(e) => setChecks((c) => c.map((v, j) => (j === i ? e.target.checked : v)))} />
            </li>
          ))}
        </ul>
        <p className={`small mt-4 mb-0 ${done === CHECKLIST.length ? 'strong' : 'muted'}`} aria-live="polite">
          {done === CHECKLIST.length ? 'All checks complete — have a safe shift.' : `${done} of ${CHECKLIST.length} checks done.`}
        </p>
      </Panel>

      <Button variant="danger" size="lg" block icon={LogOut} onClick={doSignOut}>Sign out</Button>
    </div>
  );
}
