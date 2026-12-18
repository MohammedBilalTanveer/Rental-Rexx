// Editable demo content & system configuration.
import { resetDB } from '../data/store';
import { mutate, logActivity, ServiceError } from './core';

/** Shallow-merge a settings section, e.g. updateSettings({ company: {...} }, actor). */
export async function updateSettings(patch, actor, summary = 'Updated settings') {
  return mutate((draft) => {
    Object.entries(patch).forEach(([k, v]) => {
      draft.settings[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...draft.settings[k], ...v } : v;
    });
    logActivity(draft, actor, 'settings.update', 'settings', Object.keys(patch).join(','), summary);
    return draft.settings;
  }, 400);
}

export async function updateRolePermissions(role, permissions, actor) {
  if (role === 'superadmin' && !permissions.includes('settings.system')) throw new ServiceError('Super Admin must keep system settings access.');
  return mutate((draft) => {
    draft.settings.rolePermissions[role] = permissions;
    logActivity(draft, actor, 'roles.update', 'role', role, `Permissions updated for ${role}`);
    return draft.settings.rolePermissions;
  }, 300);
}

export const hasPermission = (db, user, perm) => !!user && (db.settings.rolePermissions[user.role] || []).includes(perm);

/** Restore the original sample data. Signs nobody out, but the session may point at removed records. */
export function resetDemoData() {
  resetDB();
}
