// Rentel Rexx demo data store: one shared, immutable snapshot persisted to localStorage.
// All portals read from and write to this store through the service layer in /src/services.
// Swap the service functions for API calls later; components never touch localStorage directly.

import { buildSeed } from './seed';

const DB_KEY = 'rentelrexx.db.v1';
const listeners = new Set();
let db = load();

function load() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1) return parsed;
    }
  } catch {
    /* storage unavailable or corrupt — fall back to a fresh seed */
  }
  const fresh = buildSeed();
  persist(fresh);
  return fresh;
}

function persist(next) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(next));
  } catch {
    /* quota or private mode — the demo keeps working in memory */
  }
}

export function getDB() {
  return db;
}

/**
 * Apply an update. `updater` receives a structured clone it may mutate freely, or returns a new object.
 * Notifies subscribers and persists.
 */
export function updateDB(updater) {
  const draft = structuredClone(db);
  const result = updater(draft);
  db = result && typeof result === 'object' && result.version ? result : draft;
  persist(db);
  listeners.forEach((l) => l());
  return db;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function resetDB() {
  db = buildSeed();
  persist(db);
  listeners.forEach((l) => l());
  return db;
}

// Keep multiple tabs of the demo in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY && e.newValue) {
      try {
        db = JSON.parse(e.newValue);
        listeners.forEach((l) => l());
      } catch {
        /* ignore */
      }
    }
  });
}
