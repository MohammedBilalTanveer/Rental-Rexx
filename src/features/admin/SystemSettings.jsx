import { useMemo, useState } from 'react';
import { Download, RotateCcw, Lock, ShieldAlert, Database, Globe, Save } from 'lucide-react';
import {
  PageHeader, Panel, Button, Field, Textarea, Checkbox, Notice, Badge, KV, ConfirmDialog, DemoNotice, useToast,
} from '../../components/ui';
import { useDB, useCurrentUser, useAction, useTitle } from '../../hooks/useData';
import { updateSettings, resetDemoData } from '../../services/settings';
import { actorOf, getDB } from '../../services/core';
import { formatDateTime, toDateInput, TZ } from '../../utils/time';
import './ops/admin-ops.css';

const DB_KEY = 'rentelrexx.db.v1';
const APP_VERSION = '0.1.0';
const QUOTA_BYTES = 5 * 1024 * 1024; // typical per-origin localStorage limit

const fmtBytes = (n) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`);

function storageEstimate() {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw === null) return { ok: true, bytes: 0, stored: false };
    return { ok: true, bytes: new Blob([raw]).size, stored: true };
  } catch {
    return { ok: false, bytes: 0, stored: false };
  }
}

export default function SystemSettings() {
  useTitle('System settings');
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const storage = useMemo(() => storageEstimate(), [db]); // eslint-disable-line react-hooks/exhaustive-deps

  const [reg, setReg] = useState(!!db.settings.publicRegistration);
  const [banner, setBanner] = useState(db.settings.maintenanceBanner || '');
  const [runReg, { loading: regLoading }] = useAction(
    () => updateSettings({ publicRegistration: reg }, actorOf(user), `Public registration ${reg ? 'enabled' : 'disabled'}`),
    { success: 'Registration setting saved', toast }
  );
  const [runBanner, { loading: bannerLoading }] = useAction(
    (text) => updateSettings({ maintenanceBanner: text }, actorOf(user), text ? 'Maintenance banner updated' : 'Maintenance banner cleared'),
    { success: (s) => (s.maintenanceBanner ? 'Maintenance banner published' : 'Maintenance banner cleared'), toast }
  );

  const exportJson = () => {
    try {
      // Demo passwords are redacted from the export.
      const redact = (list) => list.map((p) => ({ ...p, password: p.password ? '[redacted]' : undefined }));
      const data = { ...db, customers: redact(db.customers), employees: redact(db.employees), exportedAt: new Date().toISOString(), note: 'Rentel Rexx PROTOTYPE DEMO DATA — not real company records.' };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rentel-rexx-demo-data-${toDateInput()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Demo data exported');
    } catch {
      toast.error('Export failed in this browser.');
    }
  };

  const doReset = () => {
    setResetting(true);
    setTimeout(() => {
      try {
        resetDemoData();
        const fresh = getDB().settings;
        setReg(!!fresh.publicRegistration);
        setBanner(fresh.maintenanceBanner || '');
        setResetOpen(false);
        toast.success('Demo data reset to the original sample');
      } catch {
        toast.error('Could not reset demo data.');
      }
      setResetting(false);
    }, 400);
  };

  const counts = [
    ['Bookings', db.bookings.length], ['Customers', db.customers.length], ['Employees', db.employees.length], ['Vehicles', db.vehicles.length],
    ['Support tickets', db.tickets.length], ['Ratings', db.ratings.length], ['Activity entries', db.activity.length], ['Website enquiries', db.contactMessages.length],
  ];
  const savedBanner = db.settings.maintenanceBanner || '';

  return (
    <div className="stack-lg">
      <PageHeader title="System settings" subtitle="Platform-wide switches, data management and environment details." />

      <div className="split-even">
        <Panel title={<h2 className="row" style={{ gap: 8 }}><Globe size={16} aria-hidden="true" /> Public access</h2>}>
          <div className="stack">
            <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); runReg(); }}>
              <Checkbox label={<span><strong>Allow public customer registration</strong><span className="ao-block xs muted">When off, the Register page tells visitors to contact Rentel Rexx; existing customers can still sign in.</span></span>}
                checked={reg} onChange={(e) => setReg(e.target.checked)} />
              <div><Button size="sm" variant="primary" type="submit" icon={Save} loading={regLoading} disabled={reg === !!db.settings.publicRegistration}>Save</Button></div>
            </form>
            <hr className="ao-hr" />
            <div className="stack-sm">
              <div className="row-between"><strong className="small">Online pricing display</strong><Badge tone="neutral"><Lock size={12} aria-hidden="true" /> Locked</Badge></div>
              <label className="check" aria-disabled="true">
                <input type="checkbox" checked={false} disabled readOnly />
                <span>Not enabled — awaiting approved pricing method</span>
              </label>
              <p className="xs muted mb-0">Fares are confirmed by Rentel Rexx after reviewing each request. This switch stays off until a pricing method is approved.</p>
            </div>
          </div>
        </Panel>

        <Panel title="Maintenance banner">
          <form className="stack" onSubmit={(e) => { e.preventDefault(); runBanner(banner.trim()); }}>
            <Field label="Banner text" optional hint="Shown across the top of the public website while set. Leave empty to hide it." >
              <Textarea rows={3} maxLength={240} value={banner} onChange={(e) => setBanner(e.target.value)} placeholder="e.g. Online booking requests are paused for scheduled maintenance this evening." />
            </Field>
            {banner.trim() && <div className="ao-banner-preview" aria-label="Banner preview">{banner.trim()}</div>}
            <div className="cluster">
              <Button size="sm" variant="primary" type="submit" icon={Save} loading={bannerLoading} disabled={banner.trim() === savedBanner}>{banner.trim() ? 'Publish banner' : 'Save'}</Button>
              {savedBanner && <Button size="sm" variant="ghost" onClick={() => { setBanner(''); runBanner(''); }}>Clear banner</Button>}
            </div>
            <p className="xs muted mb-0">Currently: {savedBanner ? <strong>showing</strong> : 'no banner'}</p>
          </form>
        </Panel>
      </div>

      <Panel title={<h2 className="row" style={{ gap: 8 }}><Database size={16} aria-hidden="true" /> Data management</h2>}>
        <div className="split-even">
          <div className="stack">
            <div>
              <div className="row-between"><span className="small strong">Browser storage used by the demo</span><span className="small">{storage.ok ? fmtBytes(storage.bytes) : 'Unavailable'}</span></div>
              <div className="hbar-track mt-2" role="img" aria-label={`About ${Math.max(0.1, (storage.bytes / QUOTA_BYTES) * 100).toFixed(1)}% of a typical 5 MB browser limit`}>
                <span className="hbar-fill" style={{ display: 'block', width: `${Math.min(100, Math.max(0.5, (storage.bytes / QUOTA_BYTES) * 100))}%` }} />
              </div>
              <p className="xs muted mt-2 mb-0">
                {storage.ok ? (storage.stored ? 'Estimate of the saved demo database against a typical 5 MB browser limit.' : 'Nothing saved yet — the demo is running in memory.') : 'Browser storage is blocked (private mode?). Changes last until the tab closes.'}
              </p>
            </div>
            <KV items={counts.map(([k, n]) => [k, String(n)])} />
          </div>
          <div className="stack">
            <div className="ao-action-card">
              <strong className="small">Export full demo data</strong>
              <p className="xs muted mb-0">Downloads everything in this browser as JSON (demo passwords redacted).</p>
              <div><Button size="sm" icon={Download} onClick={exportJson}>Export JSON</Button></div>
            </div>
            <div className="ao-action-card danger">
              <strong className="small">Reset demo data</strong>
              <p className="xs muted mb-0">Restores the original sample bookings, people, fleet and settings. All changes made in this browser are lost.</p>
              <div><Button size="sm" variant="danger" icon={RotateCcw} onClick={() => setResetOpen(true)}>Reset demo data…</Button></div>
            </div>
          </div>
        </div>
      </Panel>

      <div className="split-even">
        <Panel title={<h2 className="row" style={{ gap: 8 }}><ShieldAlert size={16} aria-hidden="true" /> Session & security</h2>}>
          <Notice tone="warn" title="This is not production security.">
            Sign-in, roles and permissions in this frontend demo are checked in the browser only. Data is stored unencrypted in local storage and
            demo passwords are plain text. A production Rentel Rexx system needs server-side authentication, hashed passwords, authorisation on every request,
            session expiry, audit logging and HTTPS.
          </Notice>
        </Panel>
        <Panel title="Environment">
          <KV items={[
            ['Application', 'Rentel Rexx frontend (prototype)'],
            ['Version', APP_VERSION],
            ['Build mode', import.meta.env.MODE],
            ['Data store', `Browser localStorage · ${DB_KEY}`],
            ['Demo data seeded', formatDateTime(db.seededAt)],
            ['Time zone', `${TZ} (all times shown in Melbourne time)`],
            ['Backend', 'None — service layer simulates API calls'],
          ]} />
        </Panel>
      </div>

      <DemoNotice />

      <ConfirmDialog
        open={resetOpen}
        danger
        title="Reset all demo data?"
        confirmLabel="Reset demo data"
        loading={resetting}
        onClose={() => !resetting && setResetOpen(false)}
        onConfirm={doReset}
        message="Every booking, account, vehicle, setting and log entry created in this browser will be replaced with the original sample data. This cannot be undone. Export the data first if you want a copy."
      />
    </div>
  );
}
