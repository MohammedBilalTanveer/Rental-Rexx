// Customers and employees (demo).
import { EMPLOYEE_ROLES, ROLE_LABELS } from '../data/constants';
import { mutate, uid, nowIso, logActivity, notify, ServiceError } from './core';

const norm = (s) => String(s || '').trim().toLowerCase();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validatePerson(draft, p, { selfId, needPassword } = {}) {
  const e = {};
  if (!p.name?.trim()) e.name = 'Enter a name.';
  if (!EMAIL_RE.test(p.email || '')) e.email = 'Enter a valid email.';
  else if ([...draft.customers, ...draft.employees].some((x) => x.id !== selfId && norm(x.email) === norm(p.email))) e.email = 'This email is already in use.';
  if (p.phone && !/^[\d\s()+-]{6,}$/.test(p.phone)) e.phone = 'Enter a valid phone number.';
  if (needPassword && (!p.password || p.password.length < 8)) e.password = 'Use at least 8 characters.';
  return e;
}

// ---------------- Customers
export async function saveCustomer(data, actor) {
  return mutate((draft) => {
    const existing = data.id ? draft.customers.find((c) => c.id === data.id) : null;
    const errors = validatePerson(draft, data, { selfId: data.id, needPassword: !existing });
    if (Object.keys(errors).length) throw new ServiceError('Please check the highlighted fields.', errors);
    if (existing) {
      const { password, ...rest } = data;
      Object.assign(existing, rest, password ? { password } : {});
      logActivity(draft, actor, 'customer.update', 'customer', existing.id, `Updated customer ${existing.name}`);
      return existing;
    }
    const c = {
      id: uid('cus'), role: 'customer', status: 'active', verified: true, flagged: false, createdAt: nowIso(), company: '', notes: '',
      contactMethod: 'email', countryCode: '+61', ...data, name: data.name.trim(), email: data.email.trim(),
    };
    draft.customers.push(c);
    logActivity(draft, actor, 'customer.create', 'customer', c.id, `Created customer ${c.name}`);
    return c;
  });
}

export async function setCustomerStatus(id, status, actor) {
  return mutate((draft) => {
    const c = draft.customers.find((x) => x.id === id);
    c.status = status;
    logActivity(draft, actor, 'customer.status', 'customer', id, `${c.name} set to ${status}`);
    return c;
  });
}

export async function toggleCustomerFlag(id, actor) {
  return mutate((draft) => {
    const c = draft.customers.find((x) => x.id === id);
    c.flagged = !c.flagged;
    logActivity(draft, actor, 'customer.flag', 'customer', id, `${c.flagged ? 'Flagged' : 'Unflagged'} ${c.name}`);
    return c;
  }, 200);
}

/** Customer edits own profile. */
export async function updateOwnProfile(user, patch) {
  return mutate((draft) => {
    const list = user.role === 'customer' ? draft.customers : draft.employees;
    const me = list.find((x) => x.id === user.id);
    const errors = validatePerson(draft, { ...me, ...patch }, { selfId: me.id });
    if (Object.keys(errors).length) throw new ServiceError('Please check the highlighted fields.', errors);
    const allowed = ['name', 'email', 'countryCode', 'phone', 'contactMethod', 'company'];
    allowed.forEach((k) => { if (k in patch) me[k] = typeof patch[k] === 'string' ? patch[k].trim() : patch[k]; });
    return me;
  });
}

export async function changeOwnPassword(user, { current, next }) {
  return mutate((draft) => {
    const list = user.role === 'customer' ? draft.customers : draft.employees;
    const me = list.find((x) => x.id === user.id);
    if (me.password !== current) throw new ServiceError('Current password is incorrect.', { current: 'Incorrect password.' });
    if (!next || next.length < 8) throw new ServiceError('Use at least 8 characters.', { next: 'Use at least 8 characters.' });
    me.password = next;
    return true;
  });
}

// ---------------- Employees (no public signup — created by admins only)
export async function saveEmployee(data, actor) {
  return mutate((draft) => {
    if (!EMPLOYEE_ROLES.includes(data.role)) throw new ServiceError('Choose a role.', { role: 'Choose a role.' });
    if ((data.role === 'admin' || data.role === 'superadmin') && actor.role !== 'superadmin')
      throw new ServiceError('Only a Super Admin can create or edit admin accounts.');
    const existing = data.id ? draft.employees.find((e) => e.id === data.id) : null;
    if (existing && (existing.role === 'admin' || existing.role === 'superadmin') && actor.role !== 'superadmin')
      throw new ServiceError('Only a Super Admin can edit admin accounts.');
    const errors = validatePerson(draft, data, { selfId: data.id, needPassword: !existing });
    if (Object.keys(errors).length) throw new ServiceError('Please check the highlighted fields.', errors);
    if (existing) {
      const prevRole = existing.role;
      const { password, ...rest } = data;
      Object.assign(existing, rest, password ? { password } : {});
      logActivity(draft, actor, prevRole !== existing.role ? 'employee.role' : 'employee.update', 'employee', existing.id,
        prevRole !== existing.role ? `${existing.name}: role ${ROLE_LABELS[prevRole]} → ${ROLE_LABELS[existing.role]}` : `Updated employee ${existing.name}`);
      return existing;
    }
    const n = draft.employees.filter((e) => e.role === data.role).length + 1;
    const prefix = { driver: 'D', dispatcher: 'O', support: 'S', admin: 'A', superadmin: 'X' }[data.role];
    const emp = {
      id: uid('emp'), employeeNo: `RR-${prefix}${String(n).padStart(2, '0')}`, status: 'active', createdAt: nowIso(), countryCode: '+61',
      availability: data.role === 'driver' ? 'off_duty' : undefined, vehicleId: '', responsibilities: '', ...data,
      name: data.name.trim(), email: data.email.trim(),
    };
    draft.employees.push(emp);
    notify(draft, emp.id, { type: 'system', title: 'Welcome to Rentel Rexx', body: `Your ${ROLE_LABELS[emp.role]} account has been created.`, link: '' });
    logActivity(draft, actor, 'employee.create', 'employee', emp.id, `Created ${ROLE_LABELS[emp.role]} account for ${emp.name}`);
    return emp;
  });
}

export async function setEmployeeStatus(id, status, actor) {
  return mutate((draft) => {
    const e = draft.employees.find((x) => x.id === id);
    if ((e.role === 'admin' || e.role === 'superadmin') && actor.role !== 'superadmin') throw new ServiceError('Only a Super Admin can change admin accounts.');
    if (e.id === actor.id) throw new ServiceError('You cannot change the status of your own account.');
    e.status = status;
    if (status !== 'active' && e.role === 'driver') e.availability = 'off_duty';
    logActivity(draft, actor, 'employee.status', 'employee', id, `${e.name} set to ${status}`);
    return e;
  });
}

/** Driver sets own availability. */
export async function setAvailability(driverId, availability, actor) {
  return mutate((draft) => {
    const e = draft.employees.find((x) => x.id === driverId);
    e.availability = availability;
    logActivity(draft, actor, 'driver.availability', 'employee', driverId, `${e.name} is now ${availability.replace('_', ' ')}`);
    return e;
  }, 200);
}

export const drivers = (db) => db.employees.filter((e) => e.role === 'driver');
export const activeDrivers = (db) => drivers(db).filter((e) => e.status === 'active');
