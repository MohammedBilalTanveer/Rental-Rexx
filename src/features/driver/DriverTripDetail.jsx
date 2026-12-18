import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, Baby, Accessibility, MessageSquareText, MapPinned, Phone, SearchX, Users, Briefcase, Car } from 'lucide-react';
import {
  PageHeader, Panel, TripStatusBadge, Button, EmptyState, Modal, Field, Select, Input, Textarea, Notice, KV, useToast,
} from '../../components/ui';
import { JourneySummary, DriverReports, BookingNotes, mapsLink } from '../../components/ops';
import { useAction, useNow, useTitle } from '../../hooks/useData';
import { getBooking, reportTripIssue } from '../../services/bookings';
import { vehicleName, vehicleImage, categoryLabel } from '../../services/fleet';
import { actorOf } from '../../services/core';
import { DRIVER_REPORT_TYPES } from '../../data/constants';
import { formatDate, formatTime, formatRelative } from '../../utils/time';
import { useDriverData, NextStepButton, TripTracker, passengerName, isOpenTrip } from './shared';

const EMPTY_REPORT = { type: '', delayMinutes: '', text: '' };

export default function DriverTripDetail() {
  const { id } = useParams();
  const now = useNow(30000);
  const toast = useToast();
  const { db, user } = useDriverData(now);
  const b = useMemo(() => {
    const x = getBooking(db, id);
    return x && user && x.driverId === user.id ? x : null;
  }, [db, id, user]);
  useTitle(b ? `Trip ${b.reference}` : 'Trip not found');
  const [reportOpen, setReportOpen] = useState(false);
  const [report, setReport] = useState(EMPTY_REPORT);
  const [sendReport, rState] = useAction(() => reportTripIssue(b.id, report, actorOf(user)), {
    toast,
    success: () => `${DRIVER_REPORT_TYPES[report.type]} reported to operations.`,
    onDone: () => { setReportOpen(false); setReport(EMPTY_REPORT); },
  });

  if (!b) {
    return (
      <div className="drv">
        <PageHeader title="Trip not found" breadcrumb={[{ label: 'My trips', to: '/driver/trips' }, { label: 'Not found' }]} />
        <Panel>
          <EmptyState icon={SearchX} title="This trip isn’t assigned to you" action={<Button variant="primary" to="/driver/trips">Back to my trips</Button>}>
            It may have been reassigned by dispatch, or the link is out of date.
          </EmptyState>
        </Panel>
      </div>
    );
  }

  const open = isOpenTrip(b);
  const vehicle = db.vehicles.find((v) => v.id === b.vehicleId);
  const phone = b.customer?.phone ? `${b.customer.countryCode || ''} ${b.customer.phone}`.trim() : '';
  const telHref = phone ? `tel:${phone.replace(/\s/g, '')}` : '';
  const special = [
    b.pickup.instructions && { icon: MapPinned, title: 'Pickup instructions', text: b.pickup.instructions },
    b.specialRequests && { icon: MessageSquareText, title: 'Special requests', text: b.specialRequests },
    b.childSeats?.count > 0 && { icon: Baby, title: `Child seat${b.childSeats.count > 1 ? 's' : ''} × ${b.childSeats.count}`, text: b.childSeats.notes || 'Child seat required.' },
    b.accessibility && { icon: Accessibility, title: 'Accessibility', text: b.accessibility },
    b.notes && { icon: MessageSquareText, title: 'Customer notes', text: b.notes },
  ].filter(Boolean);
  const setR = (k) => (e) => setReport((r) => ({ ...r, [k]: e.target.value }));
  const destructive = report.type === 'no_show' || report.type === 'cancellation';

  return (
    <div className="drv">
      <PageHeader
        breadcrumb={[{ label: 'My trips', to: '/driver/trips' }, { label: b.reference }]}
        title={<>Trip <span className="mono" style={{ fontSize: '0.8em' }}>{b.reference}</span></>}
        actions={<TripStatusBadge value={b.tripStatus} />}
      />

      {!open && (
        <Notice tone={b.status === 'completed' ? 'ok' : 'neutral'}>
          {b.status === 'completed' ? 'This trip is completed. No further updates are needed.' : `This trip is closed${b.cancellationReason ? ` — ${b.cancellationReason}` : '.'}`}
        </Notice>
      )}

      <Panel>
        <div className="stack">
          <div className="row-between" style={{ alignItems: 'flex-end' }}>
            <div>
              <span className="eyebrow">Scheduled pickup</span>
              <div className="drv-time mt-2">{formatTime(b.pickupAt)}<small>{formatDate(b.pickupAt)}</small></div>
            </div>
            {open && <span className="small muted">{formatRelative(b.pickupAt, now)}</span>}
          </div>
          <div className="split-even" style={{ gap: 'var(--sp-5)' }}>
            <TripTracker booking={b} />
            {open && (
              <div className="stack-sm drv-action-bar">
                <NextStepButton booking={b} />
                <Button variant="danger" block icon={AlertTriangle} onClick={() => { rState.reset(); setReportOpen(true); }}>Report an issue</Button>
                <p className="xs muted mb-0">Updates are sent to Rentel Rexx operations immediately. Arrival time is recorded when you mark “arrived”.</p>
              </div>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Passenger">
        <div className="stack">
          <div className="drv-contact">
            <div className="flex-1">
              <strong>{passengerName(b)}</strong>
              <span className="small muted">{phone || 'No phone on file'}</span>
            </div>
            {telHref && <Button variant="primary" icon={Phone} href={telHref} size="lg">Call</Button>}
          </div>
          <div className="cluster small" style={{ gap: 16 }}>
            <span className="row" style={{ gap: 6 }}><Users size={16} aria-hidden="true" /> {b.passengers} passenger{b.passengers > 1 ? 's' : ''}</span>
            <span className="row" style={{ gap: 6 }}><Briefcase size={16} aria-hidden="true" /> {b.luggage?.standard || 0} standard · {b.luggage?.large || 0} large bags</span>
          </div>
          {special.length > 0 && (
            <div className="drv-callout" role="note" aria-label="Special instructions">
              {special.map((s) => (
                <div key={s.title}>
                  <h3><s.icon aria-hidden="true" /> {s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Panel>

      <Panel title="Journey" actions={<Button size="sm" variant="outline" href={mapsLink(b.pickup.address)} target="_blank" rel="noreferrer">Navigate to pickup ↗</Button>}>
        <JourneySummary booking={b} showMapsLinks />
        <p className="xs muted mt-4 mb-0">Map links open Google Maps in a new tab. Rentel Rexx does not provide in-app navigation.</p>
      </Panel>

      <Panel title="Assigned vehicle">
        {vehicle ? (
          <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <img src={vehicleImage(vehicle, 400)} alt="" style={{ width: 120, aspectRatio: '4/3', objectFit: 'cover', borderRadius: 'var(--r-md)' }} />
            <KV items={[
              ['Vehicle', vehicleName(vehicle)],
              ['Registration', <span key="r" className="mono">{vehicle.registration}</span>],
              ['Category', categoryLabel(db, vehicle.category)],
              ['Capacity', `${vehicle.passengers} passengers · ${vehicle.luggage} bags`],
            ]} />
          </div>
        ) : (
          <p className="muted small mb-0 row"><Car size={16} aria-hidden="true" /> No vehicle recorded for this trip — check with dispatch.</p>
        )}
      </Panel>

      <div className="split-even">
        <Panel title="Notes for operations">
          <BookingNotes booking={b} canAdd={open} />
        </Panel>
        <Panel title="Your reports" actions={open && <Button size="sm" variant="outline" icon={AlertTriangle} onClick={() => { rState.reset(); setReportOpen(true); }}>Report</Button>}>
          <DriverReports booking={b} />
        </Panel>
      </div>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report an issue"
        description={`${b.reference} · pickup ${formatTime(b.pickupAt)}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button variant={destructive ? 'danger-solid' : 'primary'} loading={rState.loading} disabled={!report.type} onClick={() => sendReport()}>
              {destructive ? 'Report and cancel trip' : 'Send report'}
            </Button>
          </>
        }
      >
        <form className="stack" onSubmit={(e) => { e.preventDefault(); sendReport(); }} noValidate>
          <Field label="What are you reporting?" required>
            <Select value={report.type} onChange={setR('type')} placeholder="Choose a type" options={DRIVER_REPORT_TYPES} autoFocus />
          </Field>
          {report.type === 'delay' && (
            <Field label="Expected delay (minutes)" required error={rState.fieldErrors.delayMinutes}>
              <Input type="number" inputMode="numeric" min={1} max={240} value={report.delayMinutes} onChange={setR('delayMinutes')} />
            </Field>
          )}
          {report.type && (
            <Field label="Description" required={report.type !== 'delay'} optional={report.type === 'delay'} error={rState.fieldErrors.text}>
              <Textarea rows={3} value={report.text} onChange={setR('text')} maxLength={600}
                placeholder={report.type === 'delay' ? 'e.g. Heavy traffic on the West Gate Freeway' : 'Describe what happened'} />
            </Field>
          )}
          {destructive && (
            <Notice tone="danger" title="This will cancel the booking.">
              Reporting a {report.type === 'no_show' ? 'passenger no-show' : 'cancellation'} closes the trip and marks the booking as cancelled. Operations will be notified.
            </Notice>
          )}
          {report.type === 'delay' && <p className="xs muted mb-0">The passenger is notified of the expected delay.</p>}
          {rState.error && !Object.keys(rState.fieldErrors).length && <Notice tone="danger">{rState.error}</Notice>}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>
      </Modal>
    </div>
  );
}
