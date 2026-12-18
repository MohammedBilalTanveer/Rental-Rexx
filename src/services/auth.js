// Demo authentication for Rentel Rexx. NOT production security: credentials live in browser storage
// and role checks happen only in the interface. A real backend must authenticate and authorise every request.
import { ROLES, EMPLOYEE_ROLES } from '../data/constants';
import { getDB } from '../data/store';
import { delay, mutate, uid, nowIso, logActivity, notify, ServiceError, actorOf } from './core';

const SESSION_KEY = 'rentelrexx.session.v1';
const listeners = new Set();
let session = readSession();

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
  } catch {
    return null;
  }
}
function writeSession(next) {
  session = next;
  try {
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
export const getSession = () => session;
export const subscribeSession = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === SESSION_KEY) {
      session = readSession();
      listeners.forEach((l) => l());
    }
  });
}

const norm = (s) => String(s || '').trim().toLowerCase();

/** Resolve the signed-in user record from the current DB (null if missing/inactive). */
export function currentUser(db = getDB(), s = session) {
  if (!s) return null;
  const list = s.role === ROLES.CUSTOMER ? db.customers : db.employees;
  return list.find((u) => u.id === s.userId) || null;
}

/**
 * Sign in. scope 'customer' checks customers; 'staff' checks employees.
 * Returns the user. Throws ServiceError on failure.
 */
export async function signIn({ email, password, scope }) {
  await delay(500);
  const db = getDB();
  const list = scope === 'staff' ? db.employees : db.customers;
  const user = list.find((u) => norm(u.email) === norm(email));
  if (!user || user.password !== password) throw new ServiceError('The email or password is incorrect.');
  if (user.status === 'suspended') throw new ServiceError('This account is suspended. Please contact a Rentel Rexx administrator.');
  if (user.status === 'deactivated') throw new ServiceError('This account has been deactivated.');
  if (scope === 'staff' && !EMPLOYEE_ROLES.includes(user.role)) throw new ServiceError('This is not an employee account.');
  writeSession({ userId: user.id, role: user.role, signedInAt: nowIso() });
  return user;
}

export function signOut() {
  writeSession(null);
}

/** Step 1 of customer registration: validate and "send" a simulated OTP. Returns the demo code. */
export async function startRegistration({ name, email, countryCode, phone, password }) {
  await delay(500);
  const db = getDB();
  const errors = {};
  if (!name?.trim()) errors.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || '')) errors.email = 'Enter a valid email address.';
  else if (db.customers.some((c) => norm(c.email) === norm(email)) || db.employees.some((e) => norm(e.email) === norm(email)))
    errors.email = 'An account with this email already exists. Try signing in.';
  if (!/^[\d\s()-]{6,}$/.test(phone || '')) errors.phone = 'Enter a valid mobile number.';
  if (!password || password.length < 8) errors.password = 'Use at least 8 characters.';
  if (!db.settings.publicRegistration) throw new ServiceError('Online registration is currently closed. Please contact Rentel Rexx.');
  if (Object.keys(errors).length) throw new ServiceError('Please check the highlighted fields.', errors);
  // Demo only: the code is shown on screen. No SMS or email is sent.
  return { demoCode: String(Math.floor(100000 + Math.random() * 900000)), countryCode };
}

/** Step 2: verify the simulated OTP and create the customer account. */
export async function completeRegistration(details, code, expectedCode) {
  if (String(code).trim() !== String(expectedCode)) {
    await delay(400);
    throw new ServiceError('That code does not match. Check the demo code shown on screen.');
  }
  const user = await mutate((draft) => {
    const c = {
      id: uid('cus'),
      role: ROLES.CUSTOMER,
      name: details.name.trim(),
      email: details.email.trim(),
      password: details.password,
      countryCode: details.countryCode || '+61',
      phone: details.phone.trim(),
      contactMethod: details.contactMethod || 'email',
      status: 'active',
      verified: true,
      flagged: false,
      createdAt: nowIso(),
      company: '',
      notes: '',
    };
    draft.customers.push(c);
    // Link any guest bookings made earlier with the same email.
    draft.bookings.forEach((b) => {
      if (!b.customerId && norm(b.customer.email) === norm(c.email)) b.customerId = c.id;
    });
    notify(draft, c.id, { type: 'system', title: 'Welcome to Rentel Rexx', body: 'Your demo account is ready. You can request bookings and track them here.', link: '/account' });
    logActivity(draft, actorOf(c), 'customer.registered', 'customer', c.id, `${c.name} registered an account`);
    return c;
  }, 400);
  writeSession({ userId: user.id, role: user.role, signedInAt: nowIso() });
  return user;
}

/** Instant demo sign-in used by the "demo accounts" panel. */
export async function signInAsDemo(account) {
  return signIn({ email: account.email, password: account.password, scope: account.role === 'customer' ? 'customer' : 'staff' });
}
