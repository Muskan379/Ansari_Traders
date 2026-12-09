const PREFIX = 'stockgo:';

const listeners = new Set();

function notify(key) {
  listeners.forEach((fn) => fn(key));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    notify(key);
    return true;
  } catch {
    return false;
  }
}

export function remove(key) {
  localStorage.removeItem(PREFIX + key);
  notify(key);
}

export const KEYS = {
  products: 'products',
  categories: 'categories',
  transactions: 'transactions',
  settings: 'settings',
  seeded: 'seeded',
};
