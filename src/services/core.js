// Shared helpers for the Rentel Rexx demo service layer.
import { getDB, updateDB } from '../data/store';

/** Simulated network latency so loading states are visible in the demo. */
export const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

export const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const REF_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeReference(prefix = 'RRX', len = 5) {
  let s = '';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  for (let i = 0; i < len; i += 1) s += REF_CHARS[arr[i] % REF_CHARS.length];
  return `${prefix}-${s}`;
}

export const nowIso = () => new Date().toISOString();

/** Reduce a user record to the actor stamp stored in history entries. */
export const actorOf = (u) => (u ? { id: u.id, name: u.name, role: u.role } : { id: 'guest', name: 'Website guest', role: 'guest' });

export class ServiceError extends Error {
  constructor(message, fieldErrors) {
    super(message);
    this.name = 'ServiceError';
    this.fieldErrors = fieldErrors;
  }
}

/** Run a mutation after simulated latency; returns whatever `fn(draft)` returns. */
export async function mutate(fn, ms) {
  await delay(ms);
  let out;
  updateDB((draft) => {
    out = fn(draft);
  });
  return out;
}

export function logActivity(draft, actor, action, entityType, entityId, summary) {
  draft.activity.unshift({ id: uid('ac'), at: nowIso(), actor, action, entityType, entityId, summary });
  if (draft.activity.length > 500) draft.activity.length = 500;
}

export function notify(draft, userIds, { type = 'system', title, body = '', link = '' }) {
  const ids = Array.isArray(userIds) ? userIds : [userIds];
  [...new Set(ids.filter(Boolean))].forEach((userId) => {
    draft.notifications.unshift({ id: uid('nt'), userId, at: nowIso(), type, title, body, link, read: false });
  });
}

/** Employee ids for a set of roles (active accounts only). */
export const staffIds = (draft, roles) =>
  draft.employees.filter((e) => roles.includes(e.role) && e.status === 'active').map((e) => e.id);

export const findPerson = (db, id) => db.customers.find((c) => c.id === id) || db.employees.find((e) => e.id === id) || null;

export { getDB };
