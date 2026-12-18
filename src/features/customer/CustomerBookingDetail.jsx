import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, PencilLine, XCircle, LifeBuoy, Star, SearchX } from 'lucide-react';
import {
  PageHeader, Panel, BookingStatusBadge, Button, Notice, Timeline, EmptyState, Modal, Field, Textarea, Stars, useToast,
} from '../../components/ui';
import { JourneySummary, PassengerSummary } from '../../components/ops';
import { useAction, useTitle } from '../../hooks/useData';
import { getBooking, customerChangeRequest } from '../../services/bookings';
import { formatDateTime } from '../../utils/time';
import { useCustomerData, ChauffeurBox, CustomerStepper, RateTripForm, PENDING, CLOSED } from './shared';

export default function CustomerBookingDetail() {
  const { id } = useParams();
  const { db, user, ratings } = useCustomerData();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const b = useMemo(() => {
    const x = getBooking(db, id);
    return x && user && x.customerId === user.id ? x : null;
  }, [db, id, user]);
  useTitle(b ? `Booking ${b.reference}` : 'Booking not found');

  const [dialog, setDialog] = useState(null); // 'cancel' | 'change' | null
  const [message, setMessage] = useState('');
  const [run, { loading, error, fieldErrors, reset }] = useAction(
    () => customerChangeRequest(b.id, { kind: dialog, message }, user),
    {
      toast,
      success: () => (dialog === 'cancel' && PENDING.includes(b.status) ? 'Your request has been withdrawn.' : 'Your request has been sent to Rentel Rexx.'),
      onDone: () => { setDialog(null); setMessage(''); },
    }
  );

  useEffect(() => {
    if (location.hash === '#rate') {
      const t = setTimeout(() => document.getElementById('rate')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [location.hash]);

  if (!b) {
    return (
      <div className="stack">
        <PageHeader title="Booking not found" breadcrumb={[{ label: 'My bookings', to: '/account/bookings' }, { label: 'Not found' }]} />
        <Panel>
          <EmptyState icon={SearchX} title="We couldn’t find this booking" action={<Button variant="primary" to="/account/bookings">Back to my bookings</Button>}>
            It may have been removed, or it belongs to a different account.
          </EmptyState>
        </Panel>
      </div>
    );
  }

  const rating = ratings.find((r) => r.bookingId === b.id);
  const closed = CLOSED.includes(b.status);
  const canChange = ['requested', 'under_review', 'confirmed', 'driver_assigned'].includes(b.status);
  const isPending = PENDING.includes(b.status);
  // Customer-facing history: hide note entries and show staff as the Rentel Rexx team.
  const history = [...b.history]
    .filter((h) => !/note/i.test(h.action || ''))
    .map((h) => ({ ...h, by: { name: h.by?.role === 'customer' ? 'You' : h.by?.role === 'driver' ? 'Your chauffeur' : 'Rentel Rexx' } }))
    .reverse();
  const lastRequest = [...b.history].reverse().find((h) => /requested by customer/i.test(h.action || ''));
  const openDialog = (kind) => { reset(); setMessage(''); setDialog(kind); };
  const policy = db.settings.policies?.cancellation;

  return (
    <div className="stack-lg">
      <PageHeader
        breadcrumb={[{ label: 'My bookings', to: '/account/bookings' }, { label: b.reference }]}
        title={<>Booking <span className="mono" style={{ fontSize: '0.8em' }}>{b.reference}</span></>}
        subtitle={`Pickup ${formatDateTime(b.pickupAt)} (Melbourne time)`}
        actions={<><BookingStatusBadge value={b.status} customer /><Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/account/bookings')}>All bookings</Button></>}
      />

      {closed ? (
        <Notice tone={b.status === 'rejected' ? 'danger' : 'neutral'} title={b.status === 'rejected' ? 'We were unable to fulfil this request.' : 'This booking was cancelled.'}>
          {b.cancellationReason || 'Please contact Rentel Rexx if you have any questions.'}
        </Notice>
      ) : (
        <Panel title="Progress">
          <CustomerStepper booking={b} />
          {isPending && <p className="small muted mt-4 mb-0">Rentel Rexx reviews every request and will confirm the details with you. Submitting a request does not guarantee the booking.</p>}
          {b.tripStatus === 'en_route' && <p className="small mt-4 mb-0">Your chauffeur is on the way to the pickup point.</p>}
          {b.tripStatus === 'arrived' && <p className="small mt-4 mb-0"><strong>Your chauffeur has arrived</strong> at the pickup point.</p>}
        </Panel>
      )}

      {lastRequest && !closed && (
        <Notice tone="info" title={`${lastRequest.action} on ${formatDateTime(lastRequest.at)}.`}>
          Our team will be in touch to confirm. “{lastRequest.detail}”
        </Notice>
      )}

      <div className="split">
        <div className="stack-lg">
          <Panel title="Journey"><JourneySummary booking={b} /></Panel>
          <Panel title="Passengers & vehicle"><PassengerSummary booking={b} /></Panel>
          <Panel title="Booking history">
            <Timeline entries={history} formatAt={formatDateTime} />
          </Panel>
        </div>

        <div className="stack-lg">
          {!closed && (
            <Panel title="Chauffeur & vehicle">
              <ChauffeurBox booking={b} />
            </Panel>
          )}

          {b.status === 'completed' && (
            <Panel title={rating ? 'Your rating' : 'Rate this trip'} id="rate">
              {rating ? (
                <div className="stack-sm">
                  <Stars value={rating.score} />
                  {rating.comment ? <p className="small mb-0">“{rating.comment}”</p> : <p className="small muted mb-0">No comment added.</p>}
                  <span className="xs muted">Submitted {formatDateTime(rating.createdAt)}. Thank you for your feedback.</span>
                </div>
              ) : (
                <RateTripForm booking={b} compact />
              )}
            </Panel>
          )}

          <Panel title="Manage this booking">
            <div className="stack-sm">
              {canChange && (
                <Button variant="outline" block icon={PencilLine} onClick={() => openDialog('change')}>Request a change</Button>
              )}
              {canChange && (
                <Button variant="danger" block icon={XCircle} onClick={() => openDialog('cancel')}>
                  {isPending ? 'Cancel request' : 'Request cancellation'}
                </Button>
              )}
              <Button variant="ghost" block icon={LifeBuoy} to={`/account/support?booking=${b.id}`}>Get help with this booking</Button>
              {b.status === 'completed' && !rating && (
                <Button variant="gold" block icon={Star} onClick={() => document.getElementById('rate')?.scrollIntoView({ behavior: 'smooth' })}>Rate this trip</Button>
              )}
              {b.status === 'in_progress' && <p className="xs muted mb-0">Changes can’t be requested while the trip is in progress. Please speak to your chauffeur or contact support.</p>}
            </div>
          </Panel>
          {b.isDemoSubmission && <Notice tone="gold">This is a demo request stored in this browser only.</Notice>}
        </div>
      </div>

      <Modal
        open={!!dialog}
        onClose={() => setDialog(null)}
        title={dialog === 'cancel' ? (isPending ? 'Cancel this request?' : 'Request cancellation') : 'Request a change'}
        description={`${b.reference} · ${formatDateTime(b.pickupAt)}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>Keep booking as is</Button>
            <Button variant={dialog === 'cancel' ? 'danger-solid' : 'primary'} loading={loading} onClick={() => run()} disabled={!message.trim()}>
              {dialog === 'cancel' ? (isPending ? 'Withdraw request' : 'Send cancellation request') : 'Send change request'}
            </Button>
          </>
        }
      >
        <div className="stack">
          {dialog === 'cancel' && isPending && (
            <p className="small mb-0">This request hasn’t been confirmed yet, so it will be <strong>withdrawn immediately</strong>.</p>
          )}
          {dialog === 'cancel' && !isPending && (
            <p className="small mb-0">Your booking is confirmed, so this sends a <strong>cancellation request</strong> to Rentel Rexx. The booking stays active until our team confirms the cancellation with you.</p>
          )}
          {dialog === 'change' && (
            <p className="small mb-0">Tell us what you would like to change — for example the pickup time, address or number of passengers. Our team will confirm whether the change is possible.</p>
          )}
          <Field label={dialog === 'cancel' ? 'Reason' : 'What would you like to change?'} required error={fieldErrors.message ? 'Please add a short message.' : undefined}>
            <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} autoFocus maxLength={800} />
          </Field>
          {policy && <Notice tone="gold" title="Cancellation policy:">{policy}</Notice>}
          {error && !fieldErrors.message && <Notice tone="danger">{error}</Notice>}
        </div>
      </Modal>
    </div>
  );
}
