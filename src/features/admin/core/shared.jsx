// Small helpers shared by the admin core pages (overview, bookings, customers, employees).
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Button, EmptyState, Badge } from '../../../components/ui';
import { formatDate } from '../../../utils/time';

export const isAdminRole = (u) => !!u && (u.role === 'admin' || u.role === 'superadmin');
export const isAdminAccount = (e) => !!e && (e.role === 'admin' || e.role === 'superadmin');

/** "+61 412 345 678" or ''. */
export const phoneOf = (p) => (p?.phone ? `${p.countryCode || ''} ${p.phone}`.trim() : '');

export const SOURCE_LABELS = {
  website: 'Website (demo request)',
  admin: 'Created by staff',
  seed: 'Sample data',
};

/**
 * Modal state that can be opened from the URL with `?new=1` (quick links).
 * The param is removed once consumed so closing the dialog does not reopen it.
 */
export function useQueryModal(key = 'new') {
  const [params, setParams] = useSearchParams();
  const flagged = params.get(key) === '1';
  const [open, setOpen] = useState(flagged);
  useEffect(() => {
    if (!flagged) return;
    setOpen(true);
    const next = new URLSearchParams(params);
    next.delete(key);
    setParams(next, { replace: true });
  }, [flagged, key, params, setParams]);
  return [open, setOpen];
}

/** Consistent "record not found" state. */
export function NotFoundState({ title = 'Record not found', children, backTo, backLabel = 'Back' }) {
  return (
    <div className="panel">
      <EmptyState icon={SearchX} title={title} action={backTo && <Button to={backTo} icon={ArrowLeft} variant="outline">{backLabel}</Button>}>
        {children || 'It may have been removed, or the demo data was reset in this browser.'}
      </EmptyState>
    </div>
  );
}

/** Licence / document expiry badge: expired, due within 60 days, or valid. */
export function ExpiryBadge({ value, now = Date.now() }) {
  if (!value) return <Badge tone="neutral">Not recorded</Badge>;
  const days = Math.floor((new Date(value).getTime() - now) / 86400000);
  if (days < 0) return <Badge tone="danger">Expired {formatDate(value)}</Badge>;
  if (days <= 60) return <Badge tone="warn">Expires in {days} day{days === 1 ? '' : 's'}</Badge>;
  return <Badge tone="ok">Valid to {formatDate(value)}</Badge>;
}
