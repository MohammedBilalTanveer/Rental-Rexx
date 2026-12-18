import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, LayoutGrid, List, Users, Briefcase, Globe, EyeOff, Satellite, AlertTriangle, Car } from 'lucide-react';
import {
  PageHeader, Panel, Button, SearchInput, Field, Select, Badge, VehicleStatusBadge, DataTable, EmptyState, DemoNotice, Stat,
} from '../../components/ui';
import { useDB, useCurrentUser, useNow, useTitle } from '../../hooks/useData';
import { categoryLabel, vehicleName } from '../../services/fleet';
import { hasPermission } from '../../services/settings';
import { VEHICLE_STATUS_META } from '../../data/constants';
import VehicleForm from './ops/VehicleForm';
import { VehicleImg, docAlerts } from './ops/shared';
import './ops/admin-ops.css';

function DocWarnings({ vehicle, now }) {
  const a = docAlerts(vehicle, now);
  if (!a.expired && !a.soon) return <span className="xs muted">Documents current</span>;
  return (
    <span className="cluster" style={{ gap: 4 }}>
      {a.expired > 0 && <Badge tone="danger">{a.expired} expired</Badge>}
      {a.soon > 0 && <Badge tone="warn">{a.soon} due ≤30 days</Badge>}
    </span>
  );
}

const WebsiteFlag = ({ on }) => (on
  ? <span className="ao-flag on"><Globe aria-hidden="true" /> On website</span>
  : <span className="ao-flag"><EyeOff aria-hidden="true" /> Hidden</span>);

export default function AdminFleet() {
  useTitle('Fleet & vehicles');
  const db = useDB();
  const user = useCurrentUser();
  const now = useNow(60000);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const canManage = hasPermission(db, user, 'fleet.manage');
  const [view, setView] = useState('grid');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [website, setWebsite] = useState('');

  const addOpen = params.get('new') === '1' && canManage;
  const closeAdd = () => { const p = new URLSearchParams(params); p.delete('new'); setParams(p, { replace: true }); };
  const openAdd = () => { const p = new URLSearchParams(params); p.set('new', '1'); setParams(p); };

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.vehicles
      .filter((v) => !s || [v.registration, v.make, v.model, v.gpsDeviceId, v.year].join(' ').toLowerCase().includes(s))
      .filter((v) => !category || v.category === category)
      .filter((v) => !status || v.status === status)
      .filter((v) => !website || (website === 'shown' ? v.showOnWebsite : !v.showOnWebsite))
      .sort((a, b) => a.registration.localeCompare(b.registration));
  }, [db.vehicles, q, category, status, website]);

  const totals = useMemo(() => {
    const t = { all: db.vehicles.length, available: 0, out: 0, docs: 0 };
    db.vehicles.forEach((v) => {
      if (v.status === 'available') t.available += 1;
      if (v.status === 'in_service' || v.status === 'inactive') t.out += 1;
      const a = docAlerts(v, now);
      if (a.expired || a.soon) t.docs += 1;
    });
    return t;
  }, [db.vehicles, now]);

  const filtersOn = q || category || status || website;
  const clear = () => { setQ(''); setCategory(''); setStatus(''); setWebsite(''); };

  const columns = [
    { key: 'vehicle', label: 'Vehicle', render: (v) => (
      <div className="row" style={{ gap: 12 }}>
        <VehicleImg vehicle={v} w={160} className="ao-thumb" alt="" />
        <div>
          <Link to={`/admin/fleet/${v.id}`} className="cell-main ao-link">{v.registration}</Link>
          <div className="cell-sub">{vehicleName(v)}{v.year ? ` · ${v.year}` : ''}</div>
        </div>
      </div>
    ) },
    { key: 'category', label: 'Category', render: (v) => categoryLabel(db, v.category) },
    { key: 'cap', label: 'Capacity', render: (v) => <span className="nowrap">{v.passengers} pax · {v.luggage} bags</span> },
    { key: 'status', label: 'Status', render: (v) => <VehicleStatusBadge value={v.status} /> },
    { key: 'web', label: 'Website', render: (v) => <WebsiteFlag on={v.showOnWebsite} /> },
    { key: 'gps', label: 'GPS device', render: (v) => (v.gpsDeviceId ? <span className="mono xs">{v.gpsDeviceId}</span> : <span className="xs muted">None</span>) },
    { key: 'docs', label: 'Documents', render: (v) => <DocWarnings vehicle={v} now={now} /> },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Fleet & vehicles"
        subtitle="Vehicles, availability, documents and what appears on the public Rentel Rexx website."
        actions={canManage && <Button variant="primary" icon={Plus} onClick={openAdd}>Add vehicle</Button>}
      />

      <div className="grid-4">
        <Stat label="Vehicles" value={totals.all} icon={Car} meta="in the demo fleet" />
        <Stat label="Available" value={totals.available} meta="ready for assignment" />
        <Stat label="Out of service" value={totals.out} meta="in service or inactive" />
        <Stat label="Document alerts" value={totals.docs} icon={AlertTriangle} meta="expired or due within 30 days" accent={totals.docs > 0} />
      </div>

      <Panel flush>
        <div className="toolbar" role="search" aria-label="Filter vehicles">
          <SearchInput label="Search fleet" placeholder="Registration, make, model, GPS id" value={q} onChange={(e) => setQ(e.target.value)} />
          <Field label="Category">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} placeholder="All categories" options={db.settings.vehicleCategories.map((c) => ({ value: c.id, label: c.label }))} />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={VEHICLE_STATUS_META} />
          </Field>
          <Field label="Website">
            <Select value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Shown & hidden" options={{ shown: 'Shown on website', hidden: 'Hidden from website' }} />
          </Field>
          <div className="ao-viewtoggle" role="group" aria-label="Layout">
            <Button size="sm" variant={view === 'grid' ? 'primary' : 'outline'} icon={LayoutGrid} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grid</Button>
            <Button size="sm" variant={view === 'table' ? 'primary' : 'outline'} icon={List} aria-pressed={view === 'table'} onClick={() => setView('table')}>Table</Button>
          </div>
        </div>
        <div className="ao-resultbar">
          <span className="small muted" aria-live="polite">{rows.length} of {db.vehicles.length} vehicle{db.vehicles.length === 1 ? '' : 's'}</span>
          {filtersOn && <Button size="sm" variant="ghost" onClick={clear}>Clear filters</Button>}
        </div>

        {!db.vehicles.length ? (
          <EmptyState icon={Car} title="No vehicles yet" action={canManage && <Button variant="primary" icon={Plus} onClick={openAdd}>Add the first vehicle</Button>}>
            Add Rentel Rexx vehicles to assign them to bookings and show them on the website.
          </EmptyState>
        ) : !rows.length ? (
          <EmptyState title="No vehicles match these filters" action={<Button variant="outline" onClick={clear}>Clear filters</Button>} />
        ) : view === 'table' ? (
          <DataTable columns={columns} rows={rows} rowLink={(v) => `/admin/fleet/${v.id}`} caption="Fleet vehicles" />
        ) : (
          <ul className="ao-fleet-grid">
            {rows.map((v) => (
              <li key={v.id} className="ao-vcard">
                <div className="ao-vcard-media">
                  <VehicleImg vehicle={v} w={640} alt="" />
                  <span className="ao-vcard-status"><VehicleStatusBadge value={v.status} /></span>
                </div>
                <div className="ao-vcard-body">
                  <div className="row-between" style={{ alignItems: 'flex-start' }}>
                    <div>
                      <p className="eyebrow mb-0">{categoryLabel(db, v.category)}</p>
                      <h3 className="ao-vcard-title">
                        <Link to={`/admin/fleet/${v.id}`} className="ao-stretched">{v.registration}</Link>
                      </h3>
                      <p className="small muted mb-0">{vehicleName(v)}{v.year ? ` · ${v.year}` : ''}</p>
                    </div>
                    <WebsiteFlag on={v.showOnWebsite} />
                  </div>
                  <ul className="ao-vcard-meta">
                    <li><Users aria-hidden="true" /> {v.passengers} passengers</li>
                    <li><Briefcase aria-hidden="true" /> {v.luggage} bags</li>
                    <li><Satellite aria-hidden="true" /> {v.gpsDeviceId ? <span className="mono">{v.gpsDeviceId}</span> : 'No GPS device'}</li>
                  </ul>
                  <DocWarnings vehicle={v} now={now} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <DemoNotice>Fleet records are sample demo data stored in this browser. Vehicle specifications shown publicly must be confirmed by Rentel Rexx.</DemoNotice>

      {addOpen && (
        <VehicleForm open vehicle={null} onClose={closeAdd} onSaved={(v) => navigate(`/admin/fleet/${v.id}`, { replace: true })} />
      )}
    </div>
  );
}
