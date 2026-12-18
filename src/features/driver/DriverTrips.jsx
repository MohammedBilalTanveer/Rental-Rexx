import { useSearchParams } from 'react-router-dom';
import { Car } from 'lucide-react';
import { PageHeader, Tabs, EmptyState, Panel } from '../../components/ui';
import { useNow, useTitle } from '../../hooks/useData';
import { useDriverData, TripTile } from './shared';
import './driver.css';

const TAB_IDS = ['today', 'upcoming', 'active', 'completed', 'cancelled'];
const EMPTY = {
  today: 'No trips scheduled for today.',
  upcoming: 'No upcoming assignments after today.',
  active: 'You have no trip in progress.',
  completed: 'Completed trips will appear here.',
  cancelled: 'No cancelled or no-show trips.',
};

export default function DriverTrips() {
  useTitle('My trips');
  const now = useNow(60000);
  const { todays, upcoming, active, completed, cancelled } = useDriverData(now);
  const [params, setParams] = useSearchParams();
  const tab = TAB_IDS.includes(params.get('tab')) ? params.get('tab') : 'today';
  const lists = { today: todays, upcoming, active, completed, cancelled };
  const tabs = [
    { id: 'today', label: 'Today', count: todays.length },
    { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
    { id: 'active', label: 'Active', count: active.length },
    { id: 'completed', label: 'Completed', count: completed.length },
    { id: 'cancelled', label: 'Cancelled', count: cancelled.length },
  ];
  const rows = lists[tab];

  return (
    <div className="drv">
      <PageHeader title="My trips" subtitle="Only trips assigned to you are shown. Times are Melbourne time." />
      <Tabs tabs={tabs} value={tab} onChange={(id) => setParams({ tab: id }, { replace: true })} label="Trip groups" />
      <div role="tabpanel" aria-label={tabs.find((t) => t.id === tab).label}>
        {rows.length ? (
          <ul className="trip-list">
            {rows.map((b) => <li key={b.id}><TripTile booking={b} /></li>)}
          </ul>
        ) : (
          <Panel><EmptyState icon={Car} title="Nothing here">{EMPTY[tab]}</EmptyState></Panel>
        )}
      </div>
    </div>
  );
}
