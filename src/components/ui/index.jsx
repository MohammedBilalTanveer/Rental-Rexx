// Rentel Rexx UI primitives. Import from 'components/ui'.
import { forwardRef, useId, Children, cloneElement, isValidElement } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Info, CheckCircle2, AlertTriangle, Search, Star, Inbox } from 'lucide-react';
import {
  BOOKING_STATUS_META, TRIP_STATUS_META, TICKET_STATUS_META, TICKET_PRIORITY_META, VEHICLE_STATUS_META,
  ACCOUNT_STATUS_META, PUNCTUALITY_META, GPS_STATUS_META, AVAILABILITY_META, ROLE_LABELS,
} from '../../data/constants';

export { Modal, ConfirmDialog } from './Modal';
export { ToastProvider, useToast } from './Toast';
export { DataTable } from './DataTable';
export { Wordmark } from './Wordmark';

const cx = (...c) => c.filter(Boolean).join(' ');

// ---------------------------------------------------------------- Button
/**
 * <Button variant="primary|gold|outline|ghost|danger|outline-light" size="sm|lg" to="/path" loading icon={Icon}>
 */
export const Button = forwardRef(function Button(
  { variant = 'outline', size, block, loading, icon: Icon, iconRight: IconRight, to, href, className, children, disabled, type = 'button', ...rest },
  ref
) {
  const cls = cx('btn', `btn-${variant}`, size && `btn-${size}`, block && 'btn-block', !children && 'btn-icon', className);
  const inner = (
    <>
      {loading ? <span className="spinner" aria-hidden="true" /> : Icon ? <Icon aria-hidden="true" /> : null}
      {children}
      {IconRight && !loading ? <IconRight aria-hidden="true" /> : null}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{inner}</Link>;
  if (href) return <a ref={ref} href={href} className={cls} {...rest}>{inner}</a>;
  return (
    <button ref={ref} type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  );
});

// ---------------------------------------------------------------- Form fields
/**
 * Field wires label/hint/error to its single child control via id + aria attributes.
 * <Field label="Email" required error={errors.email} hint="..."><input className="input" .../></Field>
 */
export function Field({ label, required, optional, hint, error, children, className, id: idProp }) {
  const auto = useId();
  const id = idProp || `f${auto.replace(/:/g, '')}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const child = Children.only(children);
  const control = isValidElement(child)
    ? cloneElement(child, {
        id: child.props.id || id,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': [hintId, errId, child.props['aria-describedby']].filter(Boolean).join(' ') || undefined,
        'aria-required': required || undefined,
      })
    : child;
  return (
    <div className={cx('field', className)}>
      {label && (
        <label className="label" htmlFor={child.props?.id || id}>
          {label}
          {required && <span className="req" aria-hidden="true">*</span>}
          {optional && <span className="opt">(optional)</span>}
        </label>
      )}
      {control}
      {hint && !error && <span className="field-hint" id={hintId}>{hint}</span>}
      {error && (
        <span className="field-error" id={errId} role="alert">
          <AlertCircle size={13} aria-hidden="true" /> {error}
        </span>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cx('input', className)} {...p} />;
});
export const Textarea = forwardRef(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cx('textarea', className)} {...p} />;
});
/** <Select options={[{value,label}] | {value:label}} placeholder="Choose…" /> */
export const Select = forwardRef(function Select({ className, options = [], placeholder, children, ...p }, ref) {
  const opts = Array.isArray(options) ? options : Object.entries(options).map(([value, label]) => ({ value, label: typeof label === 'object' ? label.label : label }));
  return (
    <select ref={ref} className={cx('select', className)} {...p}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {opts.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
      ))}
      {children}
    </select>
  );
});
export function Checkbox({ label, className, ...p }) {
  return (
    <label className={cx('check', className)}>
      <input type="checkbox" {...p} />
      <span>{label}</span>
    </label>
  );
}

export function SearchInput({ label = 'Search', className, ...p }) {
  const id = useId();
  return (
    <div className={cx('field grow', className)}>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="search-input">
        <Search aria-hidden="true" />
        <input id={id} type="search" className="input" {...p} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Badges
export function Badge({ tone = 'neutral', children, noDot, className, title }) {
  return <span className={cx('badge', `tone-${tone}`, noDot && 'no-dot', className)} title={title}>{children}</span>;
}
const metaBadge = (META, fallbackLabel) =>
  function MetaBadge({ value, label, className }) {
    const m = META[value] || { label: fallbackLabel || value || '—', tone: 'neutral' };
    return <Badge tone={m.tone} className={className}>{label || m.label}</Badge>;
  };
export const BookingStatusBadge = ({ value, customer }) => {
  const m = BOOKING_STATUS_META[value] || { label: value, tone: 'neutral' };
  return <Badge tone={m.tone}>{customer ? m.customerLabel : m.label}</Badge>;
};
export const TripStatusBadge = metaBadge(TRIP_STATUS_META, 'Not assigned');
export const TicketStatusBadge = metaBadge(TICKET_STATUS_META);
export const PriorityBadge = metaBadge(TICKET_PRIORITY_META);
export const VehicleStatusBadge = metaBadge(VEHICLE_STATUS_META);
export const AccountStatusBadge = metaBadge(ACCOUNT_STATUS_META);
export const GpsStatusBadge = metaBadge(GPS_STATUS_META);
export const AvailabilityBadge = metaBadge(AVAILABILITY_META);
export const PunctualityBadge = ({ value, minutes, overdue }) => {
  const m = PUNCTUALITY_META[value] || PUNCTUALITY_META.pending;
  let suffix = '';
  if (minutes !== null && minutes !== undefined && value !== 'pending' && value !== 'not_recorded') {
    suffix = overdue ? ` · ${minutes} min overdue` : minutes === 0 ? '' : ` · ${Math.abs(minutes)} min ${minutes > 0 ? 'late' : 'early'}`;
  }
  return <Badge tone={m.tone}>{overdue ? 'Delayed — no arrival yet' : m.label}{suffix}</Badge>;
};
export const RoleBadge = ({ role }) => <Badge tone={role === 'superadmin' ? 'navy' : role === 'admin' ? 'gold' : 'neutral'} noDot>{ROLE_LABELS[role] || role}</Badge>;

// ---------------------------------------------------------------- Notice
const NOTICE_ICONS = { info: Info, warn: AlertTriangle, danger: AlertCircle, ok: CheckCircle2, gold: Info, neutral: Info };
export function Notice({ tone = 'info', title, children, className, icon }) {
  const Icon = icon || NOTICE_ICONS[tone] || Info;
  return (
    <div className={cx('notice', `tone-${tone}`, className)} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon aria-hidden="true" />
      <div>
        {title && <strong>{title} </strong>}
        {children}
      </div>
    </div>
  );
}
/** Standard "this is demo data" notice. */
export function DemoNotice({ children, className }) {
  return (
    <Notice tone="gold" className={className}>
      {children || 'Frontend demonstration — sample data stored in this browser only. Nothing is sent to Rentel Rexx.'}
    </Notice>
  );
}

// ---------------------------------------------------------------- Layout bits
export function Panel({ title, actions, children, footer, className, bodyClassName, flush, as: As = 'section', id }) {
  return (
    <As className={cx('panel', className)} id={id} aria-labelledby={title && id ? `${id}-title` : undefined}>
      {(title || actions) && (
        <div className="panel-head">
          {typeof title === 'string' ? <h2 id={id ? `${id}-title` : undefined}>{title}</h2> : title}
          {actions && <div className="cluster">{actions}</div>}
        </div>
      )}
      {flush ? children : <div className={cx('panel-body', bodyClassName)}>{children}</div>}
      {footer && <div className="panel-foot">{footer}</div>}
    </As>
  );
}

export function PageHeader({ title, subtitle, actions, breadcrumb }) {
  return (
    <header className="page-head">
      <div>
        {breadcrumb && (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            {breadcrumb.map((b, i) => (
              <span key={i} className="row" style={{ gap: 6 }}>
                {b.to ? <Link to={b.to}>{b.label}</Link> : <span aria-current="page">{b.label}</span>}
                {i < breadcrumb.length - 1 && <span aria-hidden="true">/</span>}
              </span>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="cluster">{actions}</div>}
    </header>
  );
}

/** <Stat label="Pending" value={4} meta="needs review" icon={Clock} to="/admin/bookings?status=requested" /> */
export function Stat({ label, value, meta, icon: Icon, to, accent }) {
  const body = (
    <>
      <span className="stat-label">{Icon && <Icon aria-hidden="true" />}{label}</span>
      <span className="stat-value">{value}</span>
      {meta && <span className="stat-meta">{meta}</span>}
    </>
  );
  return to ? <Link to={to} className={cx('stat', accent && 'accent')}>{body}</Link> : <div className={cx('stat', accent && 'accent')}>{body}</div>;
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', children, action }) {
  return (
    <div className="empty">
      <Icon aria-hidden="true" />
      <h3>{title}</h3>
      {children && <p className="small">{children}</p>}
      {action}
    </div>
  );
}

export function Spinner({ label = 'Loading' }) {
  return <span className="spinner" role="status" aria-label={label} />;
}
export function LoadingBlock({ label = 'Loading…' }) {
  return <div className="loading-block"><span className="spinner" aria-hidden="true" /> {label}</div>;
}

/** <Tabs tabs={[{id,label,count}]} value onChange /> — buttons with role=tab */
export function Tabs({ tabs, value, onChange, label = 'Sections' }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" className="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}>
          {t.label}
          {t.count !== undefined && <span className="count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Stars({ value = 0, label }) {
  return (
    <span className="stars" role="img" aria-label={label || `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={i <= Math.round(value) ? '' : 'off'} fill={i <= Math.round(value) ? 'currentColor' : 'none'} aria-hidden="true" />
      ))}
    </span>
  );
}
export function StarInput({ value, onChange, label = 'Rating' }) {
  return (
    <div className="star-input" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} className={i <= value ? 'on' : ''} onClick={() => onChange(i)}>
          <Star fill={i <= value ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export function Avatar({ name = '', size, navy }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return <span className={cx('avatar', size, navy && 'navy')} aria-hidden="true">{initials || '?'}</span>;
}

/** <KV items={[['Label', value], ...]} /> — falsy values render as em dash. */
export function KV({ items }) {
  return (
    <dl className="kv">
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{k}</dt>
          <dd>{v === null || v === undefined || v === '' ? '—' : v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** History timeline: entries [{at, by:{name}, action, detail}] */
export function Timeline({ entries, formatAt }) {
  if (!entries?.length) return <p className="muted small">No history yet.</p>;
  return (
    <ol className="timeline">
      {entries.map((h, i) => (
        <li key={i}>
          <div className="t-title">{h.action || h.title}</div>
          <div className="t-meta">{formatAt ? formatAt(h.at) : h.at}{h.by?.name ? ` · ${h.by.name}` : ''}</div>
          {h.detail && <div className="t-note">{h.detail}</div>}
        </li>
      ))}
    </ol>
  );
}
