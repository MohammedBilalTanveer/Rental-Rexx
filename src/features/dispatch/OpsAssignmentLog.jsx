import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ScrollText } from 'lucide-react';
import { useDB, useTitle } from '../../hooks/useData';
import {
  PageHeader, Panel, SearchInput, Field, Select, EmptyState, Badge, RoleBadge,
} from '../../components/ui';
import { DataTable } from '../../components/ui/DataTable';
import { usePortalBase } from '../../components/ops';
import { formatDateTime } from '../../utils/time';
import './dispatch.css';

const TYPES = {
  'booking.assign': { label: 'Assignment', tone: 'info' },
  'booking.unassign': { label: 'Unassigned', tone: 'warn' },
  'booking.status': { label: 'Status change', tone: 'violet' },
  'booking.reschedule': { label: 'Rescheduled', tone: 'gold' },
  'booking.note': { label: 'Note', tone: 'neutral' },
  'trip.report': { label: 'Driver report', tone: 'danger' },
};
const norm = (s) => String(s || '').toLowerCase();

export default function OpsAssignmentLog() {
  useTitle('Assignment log');
  const db = useDB();
  const base = usePortalBase();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');

  const bk = useMemo(() => Object.fromEntries(db.bookings.map((b) => [b.id, b])), [db]);
  const rows = useMemo(() => {
    const query = norm(q).trim();
    return db.activity
      .filter((a) => TYPES[a.action])
      .filter((a) => !type || a.action === type)
      .filter((a) => !query || [a.summary, a.actor?.name, bk[a.entityId]?.reference].map(norm).join(' ').includes(query))
      .sort((a, z) => z.at.localeCompare(a.at));
  }, [db, q, type, bk]);

  const columns = [
    { key: 'at', label: 'When', render: (a) => <span className="nowrap small">{formatDateTime(a.at)}</span> },
    { key: 'type', label: 'Type', render: (a) => <Badge tone={TYPES[a.action].tone}>{TYPES[a.action].label}</Badge> },
    { key: 'summary', label: 'Summary', render: (a) => <span className="small">{a.summary}</span> },
    { key: 'actor', label: 'By', render: (a) => <span className="cluster" style={{ justifyContent: 'inherit' }}><span className="small strong">{a.actor?.name || '—'}</span>{a.actor?.role && <RoleBadge role={a.actor.role} />}</span> },
    {
      key: 'booking', label: 'Booking', render: (a) => (bk[a.entityId]
        ? <Link to={`${base}/bookings/${a.entityId}`} className="mono small">{bk[a.entityId].reference}</Link>
        : <span className="muted small">Removed</span>),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader title="Assignment log" subtitle="Dispatch-related activity: assignments, status changes, reschedules, notes and driver reports." />
      <Panel flush>
        <form className="toolbar" role="search" aria-label="Filter log" onSubmit={(e) => e.preventDefault()}>
          <SearchInput label="Search" placeholder="Booking reference, person or text" value={q} onChange={(e) => setQ(e.target.value)} />
          <Field label="Type">
            <Select value={type} onChange={(e) => setType(e.target.value)} placeholder="All types" options={Object.entries(TYPES).map(([value, m]) => ({ value, label: m.label }))} />
          </Field>
        </form>
        <DataTable
          caption="Dispatch activity log"
          columns={columns}
          rows={rows}
          onRowClick={(a) => { if (bk[a.entityId]) navigate(`${base}/bookings/${a.entityId}`); }}
          empty={<EmptyState icon={ScrollText} title="No matching activity">Dispatch actions are recorded here as they happen (stored in this browser).</EmptyState>}
        />
        <div className="panel-foot"><span className="xs muted">{rows.length} entr{rows.length === 1 ? 'y' : 'ies'} · the demo keeps the latest 500 activity records.</span></div>
      </Panel>
    </div>
  );
}
