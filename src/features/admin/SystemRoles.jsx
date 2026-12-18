import { useMemo, useState } from 'react';
import { Save, Lock, ArrowRight } from 'lucide-react';
import { PageHeader, Panel, Button, Notice, RoleBadge, DemoNotice, useToast } from '../../components/ui';
import { useDB, useCurrentUser, useAction, useTitle } from '../../hooks/useData';
import { updateRolePermissions } from '../../services/settings';
import { actorOf } from '../../services/core';
import { ROLE_LABELS, ROLE_HOME, PERMISSIONS, PORTAL_ACCESS } from '../../data/constants';
import './ops/admin-ops.css';

const ROLES = Object.keys(ROLE_LABELS);
const PERM_KEYS = Object.keys(PERMISSIONS);
const LOCKED = { superadmin: ['settings.system'] };
const PORTAL_NAMES = { account: 'Customer account', driver: 'Driver', support: 'Support', ops: 'Operations', admin: 'Admin', system: 'Super admin system' };

const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export default function SystemRoles() {
  useTitle('Roles & permissions');
  const db = useDB();
  const user = useCurrentUser();
  const toast = useToast();
  const saved = db.settings.rolePermissions;
  const [draft, setDraft] = useState(() => Object.fromEntries(ROLES.map((r) => [r, [...(saved[r] || [])]])));
  const [savingRole, setSavingRole] = useState('');
  const [run] = useAction((role) => updateRolePermissions(role, draft[role], actorOf(user)), { toast });

  const dirty = useMemo(() => Object.fromEntries(ROLES.map((r) => [r, !same(draft[r], saved[r] || [])])), [draft, saved]);
  const toggle = (role, perm) => setDraft((d) => ({ ...d, [role]: d[role].includes(perm) ? d[role].filter((p) => p !== perm) : [...d[role], perm] }));
  const save = async (role) => {
    setSavingRole(role);
    const res = await run(role);
    setSavingRole('');
    if (res) toast.success(`${ROLE_LABELS[role]} permissions saved`);
  };
  const reset = (role) => setDraft((d) => ({ ...d, [role]: [...(saved[role] || [])] }));
  const portalsFor = (role) => Object.entries(PORTAL_ACCESS).filter(([, roles]) => roles.includes(role)).map(([p]) => PORTAL_NAMES[p] || p);

  return (
    <div className="stack-lg">
      <PageHeader title="Roles & permissions" subtitle="Choose what each Rentel Rexx role can see and do in the interface." />
      <Notice tone="warn" title="Demo only —">
        permissions shape what the interface shows; real enforcement requires backend support. A production system must check every request on the server.
      </Notice>

      <div className="ao-role-cards">
        {ROLES.map((r) => (
          <div key={r} className="ao-role-card">
            <RoleBadge role={r} />
            <div className="small row" style={{ gap: 6 }}><span className="muted">Lands on</span> <ArrowRight size={14} aria-hidden="true" /> <code className="mono">{ROLE_HOME[r]}</code></div>
            <div className="xs muted">Portals: {portalsFor(r).join(', ') || '—'}</div>
            <div className="xs muted">{(saved[r] || []).length} of {PERM_KEYS.length} permissions</div>
          </div>
        ))}
      </div>

      <Panel title="Permission matrix" flush>
        <div className="ao-matrix-wrap" tabIndex={0} role="region" aria-label="Permission matrix (scroll horizontally on small screens)">
          <table className="table ao-matrix">
            <caption className="sr-only">Permissions by role. Each checkbox grants a permission to a role.</caption>
            <thead>
              <tr>
                <th scope="col">Permission</th>
                {ROLES.map((r) => <th key={r} scope="col" className="ao-matrix-role">{ROLE_LABELS[r]}{dirty[r] && <span className="ao-dirty" title="Unsaved changes"> •</span>}</th>)}
              </tr>
            </thead>
            <tbody>
              {PERM_KEYS.map((p) => (
                <tr key={p}>
                  <th scope="row"><span className="small strong">{PERMISSIONS[p]}</span><span className="mono xs muted ao-block">{p}</span></th>
                  {ROLES.map((r) => {
                    const locked = LOCKED[r]?.includes(p);
                    return (
                      <td key={r} className="ao-matrix-cell">
                        <label className="ao-matrix-check">
                          <input type="checkbox" checked={draft[r].includes(p)} disabled={locked || savingRole === r} onChange={() => toggle(r, p)}
                            aria-label={`${PERMISSIONS[p]} for ${ROLE_LABELS[r]}`} />
                          {locked && <Lock size={12} aria-label="Required" />}
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="xs muted">Save per role</th>
                {ROLES.map((r) => (
                  <td key={r} className="ao-matrix-cell">
                    <div className="stack-sm" style={{ alignItems: 'center' }}>
                      <Button size="sm" variant={dirty[r] ? 'primary' : 'outline'} icon={Save} disabled={!dirty[r]} loading={savingRole === r} onClick={() => save(r)} aria-label={`Save ${ROLE_LABELS[r]} permissions`}>Save</Button>
                      {dirty[r] && <button type="button" className="ao-textbtn xs" onClick={() => reset(r)}>Undo</button>}
                    </div>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>
      <p className="xs muted mb-0">Super Admin always keeps “System settings” so the system cannot be locked out. Route access per portal is fixed in this demo; permissions hide or show actions within screens.</p>
      <DemoNotice />
    </div>
  );
}
