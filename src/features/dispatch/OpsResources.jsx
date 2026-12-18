import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileWarning, Users, Car } from 'lucide-react';
import { useDB, useNow, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, Tabs, SearchInput, EmptyState, AvailabilityBadge, AccountStatusBadge, VehicleStatusBadge,
} from '../../components/ui';
import { DataTable } from '../../components/ui/DataTable';
import { usePortalBase } from '../../components/ops';
import { vehicleName, categoryLabel } from '../../services/fleet';
import { formatDate, formatTime, formatDateShort } from '../../utils/time';
import { isOpen, isTodayMel, DAY_MS } from './shared';
import './dispatch.css';

const norm = (s) => String(s || '').toLowerCase();

export default function OpsResources() {
  useTitle('Drivers & vehicles');
  const db = useDB();
  const now = useNow(60000);
  const base = usePortalBase();
  const [tab, setTab] = useState('drivers');
  const [q, setQ] = useState('');

  const data = useMemo(() => {
    const veh = Object.fromEntries(db.vehicles.map((v) => [v.id, v]));
    const today = db.bookings.filter((b) => isTodayMel(b.pickupAt, now) && !['cancelled', 'rejected'].includes(b.status));
    const drivers = db.employees.filter((e) => e.role === 'driver').map((d) => {
      const next = db.bookings
        .filter((b) => b.driverId === d.id && isOpen(b) && new Date(b.pickupAt).getTime() >= now - 30 * 60000)
        .sort((a, z) => a.pickupAt.localeCompare(z.pickupAt))[0];
      return { ...d, _veh: veh[d.vehicleId], _today: today.filter((b) => b.driverId === d.id).length, _next: next };
    });
    const vehicles = db.vehicles.map((v) => {
      const docs = (v.documents || []).filter((doc) => doc.expiresOn).map((doc) => ({ ...doc, days: Math.floor((new Date(doc.expiresOn).getTime() - now) / DAY_MS) }));
      return { ...v, _today: today.filter((b) => b.vehicleId === v.id).length, _expired: docs.filter((x) => x.days < 0), _soon: docs.filter((x) => x.days >= 0 && x.days <= 30) };
    });
    return { drivers, vehicles };
  }, [db, now]);

  const query = norm(q).trim();
  const drivers = data.drivers.filter((d) => !query || [d.name, d.phone, d.employeeNo, d._veh?.registration].map(norm).join(' ').includes(query));
  const vehicles = data.vehicles.filter((v) => !query || [v.registration, v.make, v.model, categoryLabel(db, v.category)].map(norm).join(' ').includes(query));

  const driverCols = [
    { key: 'name', label: 'Driver', render: (d) => <div><div className="cell-main">{d.name}</div><div className="cell-sub">{d.employeeNo}</div></div> },
    { key: 'avail', label: 'Availability', render: (d) => <AvailabilityBadge value={d.availability} /> },
    { key: 'status', label: 'Account', render: (d) => <AccountStatusBadge value={d.status} /> },
    { key: 'veh', label: 'Default vehicle', render: (d) => (d._veh ? <span className="small">{d._veh.registration} · {vehicleName(d._veh)}</span> : <span className="muted">—</span>) },
    { key: 'today', label: 'Today', render: (d) => `${d._today} trip${d._today === 1 ? '' : 's'}` },
    {
      key: 'next', label: 'Next trip', render: (d) => (d._next
        ? <Link to={`${base}/bookings/${d._next.id}`} className="small"><span className="mono">{d._next.reference}</span> · {isTodayMel(d._next.pickupAt, now) ? formatTime(d._next.pickupAt) : `${formatDateShort(d._next.pickupAt)} ${formatTime(d._next.pickupAt)}`}</Link>
        : <span className="muted">None</span>),
    },
    { key: 'phone', label: 'Phone', render: (d) => (d.phone ? <a href={`tel:${(d.countryCode || '') + d.phone.replace(/\s/g, '')}`} className="nowrap">{d.countryCode} {d.phone}</a> : '—') },
  ];

  const vehicleCols = [
    { key: 'reg', label: 'Registration', render: (v) => <span className="cell-main mono">{v.registration}</span> },
    { key: 'model', label: 'Model', render: (v) => vehicleName(v) },
    { key: 'cat', label: 'Category', render: (v) => <span className="small">{categoryLabel(db, v.category)}</span> },
    { key: 'cap', label: 'Capacity', render: (v) => <span className="nowrap small">{v.passengers} pax · {v.luggage} bags</span> },
    { key: 'status', label: 'Status', render: (v) => <VehicleStatusBadge value={v.status} /> },
    { key: 'today', label: 'Today', render: (v) => `${v._today} trip${v._today === 1 ? '' : 's'}` },
    {
      key: 'docs', label: 'Documents', render: (v) => (
        v._expired.length || v._soon.length ? (
          <div className="stack-sm" style={{ gap: 2 }}>
            {v._expired.map((doc) => <span key={doc.name} className="doc-warn"><FileWarning aria-hidden="true" /> {doc.name} expired {formatDate(doc.expiresOn)}</span>)}
            {v._soon.map((doc) => <span key={doc.name} className="doc-warn soon"><FileWarning aria-hidden="true" /> {doc.name} expires in {doc.days} day{doc.days === 1 ? '' : 's'}</span>)}
          </div>
        ) : <span className="muted small">Current</span>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader title="Drivers & vehicles" subtitle="Read-only resource view for dispatch. Staff and fleet records are managed by administrators." />
      <Panel flush>
        <div className="tabs-pad">
          <Tabs label="Resource type" value={tab} onChange={setTab} tabs={[{ id: 'drivers', label: 'Drivers', count: data.drivers.length }, { id: 'vehicles', label: 'Vehicles', count: data.vehicles.length }]} />
        </div>
        <form className="toolbar" role="search" onSubmit={(e) => e.preventDefault()}>
          <SearchInput label={tab === 'drivers' ? 'Search drivers' : 'Search vehicles'} placeholder={tab === 'drivers' ? 'Name, phone or vehicle' : 'Registration, model or category'} value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        {tab === 'drivers' ? (
          <DataTable caption="Drivers" columns={driverCols} rows={drivers} empty={<EmptyState icon={Users} title="No drivers match" />} />
        ) : (
          <DataTable caption="Vehicles" columns={vehicleCols} rows={vehicles} empty={<EmptyState icon={Car} title="No vehicles match" />} />
        )}
        <div className="panel-foot"><span className="xs muted">Document expiry is flagged 30 days ahead. Availability is set by drivers in their app (demo).</span></div>
      </Panel>
    </div>
  );
}
