import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ScrollText } from 'lucide-react';
import { PageHeader, Panel, Button, SearchInput, Field, Select, Input, DataTable, EmptyState, DemoNotice, Notice } from '../../components/ui';
import { useDB, useCurrentUser, useNow, useTitle } from '../../hooks/useData';
import { formatDateTime, formatRelative } from '../../utils/time';
import { inRange } from '../../services/reports';
import { exportCsv } from './ops/shared';
import { ENTITY_LABELS, ActorBadge, entityLink } from './ops/activity';
import './ops/admin-ops.css';

const PAGE = 50;

export default function AdminActivity() {
  useTitle('Activity log');
  const db = useDB();
  const user = useCurrentUser();
  const now = useNow(60000);
  const [q, setQ] = useState('');
  const [entity, setEntity] = useState('');
  const [actor, setActor] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const entityOptions = useMemo(() => [...new Set(db.activity.map((a) => a.entityType).filter(Boolean))]
    .map((t) => ({ value: t, label: ENTITY_LABELS[t] || t })), [db.activity]);
  const actorOptions = useMemo(() => {
    const m = new Map();
    db.activity.forEach((a) => { if (a.actor?.id && !m.has(a.actor.id)) m.set(a.actor.id, a.actor); });
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name)).map((a) => ({ value: a.id, label: a.name }));
  }, [db.activity]);

  const dateError = from && to && from > to ? 'The start date must be on or before the end date.' : '';
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.activity
      .filter((a) => !entity || a.entityType === entity)
      .filter((a) => !actor || a.actor?.id === actor)
      .filter((a) => dateError || inRange(a.at, from, to))
      .filter((a) => !s || [a.summary, a.action, a.actor?.name, a.entityType].join(' ').toLowerCase().includes(s))
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [db.activity, q, entity, actor, from, to, dateError]);
  const filtersOn = q || entity || actor || from || to;
  const clear = () => { setQ(''); setEntity(''); setActor(''); setFrom(''); setTo(''); setLimit(PAGE); };

  const columns = [
    { key: 'at', label: 'Time', render: (a) => <span className="nowrap"><span className="small">{formatDateTime(a.at)}</span><span className="cell-sub ao-block">{formatRelative(a.at, now)}</span></span> },
    { key: 'actor', label: 'Actor', render: (a) => <span className="cluster" style={{ gap: 6, justifyContent: 'inherit' }}><span className="cell-main">{a.actor?.name || '—'}</span><ActorBadge role={a.actor?.role} /></span> },
    { key: 'action', label: 'Action', render: (a) => <span className="mono xs">{a.action}</span> },
    { key: 'summary', label: 'Summary', render: (a) => <span className="small">{a.summary}</span> },
    { key: 'entity', label: 'Record', render: (a) => {
      const l = entityLink(a, db, user);
      return l ? <Link to={l.to} className="ao-link small">{l.label}</Link> : <span className="xs muted">{ENTITY_LABELS[a.entityType] || a.entityType || '—'}</span>;
    } },
  ];

  const doExport = () => exportCsv('activity-log', rows, [
    { label: 'Time (ISO)', value: 'at' }, { label: 'Actor', value: (a) => a.actor?.name }, { label: 'Actor role', value: (a) => a.actor?.role },
    { label: 'Action', value: 'action' }, { label: 'Entity type', value: 'entityType' }, { label: 'Entity id', value: 'entityId' }, { label: 'Summary', value: 'summary' },
  ]);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Activity log"
        subtitle="Audit-style record of changes made across Rentel Rexx portals."
        actions={<Button variant="outline" icon={Download} onClick={doExport} disabled={!rows.length}>Export CSV</Button>}
      />
      <Panel flush>
        <div className="toolbar" role="search" aria-label="Filter activity">
          <SearchInput label="Search" placeholder="Summary, action or person" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} />
          <Field label="Record type"><Select value={entity} onChange={(e) => { setEntity(e.target.value); setLimit(PAGE); }} placeholder="All types" options={entityOptions} /></Field>
          <Field label="Actor"><Select value={actor} onChange={(e) => { setActor(e.target.value); setLimit(PAGE); }} placeholder="Everyone" options={actorOptions} /></Field>
          <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        <div className="ao-resultbar">
          <span className="small muted" aria-live="polite">{rows.length} entr{rows.length === 1 ? 'y' : 'ies'}{filtersOn ? ' match' : ''}</span>
          {filtersOn && <Button size="sm" variant="ghost" onClick={clear}>Clear filters</Button>}
        </div>
        {dateError && <div className="ao-pad"><Notice tone="warn">{dateError} Date filter ignored.</Notice></div>}
        {!db.activity.length ? (
          <EmptyState icon={ScrollText} title="No activity recorded yet">Changes made in any portal will appear here.</EmptyState>
        ) : (
          <DataTable columns={columns} rows={rows.slice(0, limit)} caption="Activity log entries"
            empty={<EmptyState title="No activity matches these filters" action={<Button variant="outline" onClick={clear}>Clear filters</Button>} />} />
        )}
        {rows.length > limit && (
          <div className="panel-foot row-between">
            <span className="xs muted">Showing {limit} of {rows.length}</span>
            <Button size="sm" variant="outline" onClick={() => setLimit((l) => l + PAGE)}>Show more</Button>
          </div>
        )}
      </Panel>
      <DemoNotice>The demo keeps the latest 500 entries in this browser. A production audit log must be stored and protected on the server.</DemoNotice>
    </div>
  );
}
