import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useDB, useCurrentUser, useTitle } from '../../hooks/useData';
import { PageHeader, Panel, Button, Badge, EmptyState, Tabs, DemoNotice } from '../../components/ui';
import { notificationsFor, markNotificationRead, markAllNotificationsRead } from '../../services/support';
import { NOTIFICATION_TYPES } from '../../data/constants';
import { formatDateTime, formatRelative } from '../../utils/time';
import { usePortalBase } from '../../components/ops';

/** Notification centre shared by every portal. Messages are demo-only — nothing is emailed or texted. */
export default function NotificationsPage() {
  useTitle('Notifications');
  const db = useDB();
  const user = useCurrentUser();
  const base = usePortalBase();
  const navigate = useNavigate();
  const [tab, setTab] = useState('all');
  const all = useMemo(() => notificationsFor(db, user.id), [db, user.id]);
  const list = tab === 'unread' ? all.filter((n) => !n.read) : all;
  const unread = all.filter((n) => !n.read).length;

  // Links in seed data point at the natural portal; rewrite to the viewer's portal where it makes sense.
  const open = (n) => {
    markNotificationRead(n.id);
    if (!n.link) return;
    const [, , ...rest] = n.link.split('/');
    const portalPaths = ['/admin', '/ops', '/support'];
    const link = portalPaths.includes(base) && portalPaths.some((p) => n.link.startsWith(p)) ? `${base}/${rest.join('/')}` : n.link;
    navigate(link);
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Booking, trip and support updates for your Rentel Rexx account."
        actions={unread > 0 && <Button icon={CheckCheck} onClick={() => markAllNotificationsRead(user.id)}>Mark all as read</Button>}
      />
      <DemoNotice className="mb-4">Demonstration notifications only — in this frontend build no email, SMS or push messages are sent.</DemoNotice>
      <Panel flush>
        <div style={{ padding: '0 var(--sp-5)' }}>
          <Tabs value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All', count: all.length }, { id: 'unread', label: 'Unread', count: unread }]} label="Filter notifications" />
        </div>
        {list.length === 0 ? (
          <EmptyState icon={Bell} title={tab === 'unread' ? 'You’re all caught up' : 'No notifications yet'} />
        ) : (
          <ul className="list">
            {list.map((n) => (
              <li key={n.id} style={{ background: n.read ? undefined : 'var(--gold-100)' }}>
                <button type="button" onClick={() => open(n)} className="list-link" style={{ width: '100%', background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: n.link ? 'pointer' : 'default' }}>
                  <div className="flex-1">
                    <div className="row wrap" style={{ gap: 8 }}>
                      <strong>{n.title}</strong>
                      <Badge tone="neutral" noDot>{NOTIFICATION_TYPES[n.type] || 'Update'}</Badge>
                      {!n.read && <Badge tone="gold">New</Badge>}
                    </div>
                    {n.body && <div className="small muted mt-2">{n.body}</div>}
                  </div>
                  <span className="xs muted nowrap" title={formatDateTime(n.at)}>{formatRelative(n.at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
