import { initialAdmins, initialCustomers, initialVehicles } from '../data/mockUsers';
import { initialDrivers } from '../data/mockDrivers';
import { initialBookings } from '../data/mockBookings';
import {
  initialComplaints,
  initialNotifications,
  initialPayments,
  initialReviews,
} from '../data/mockData';

const STORAGE_KEY = 'drivemate_app_db_v1';
const SESSION_KEY = 'drivemate_session_v1';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function createSeedDatabase() {
  return {
    customers: clone(initialCustomers),
    drivers: clone(initialDrivers),
    admins: clone(initialAdmins),
    vehicles: clone(initialVehicles),
    bookings: clone(initialBookings),
    reviews: clone(initialReviews),
    payments: clone(initialPayments),
    notifications: clone(initialNotifications),
    complaints: clone(initialComplaints),
    contactMessages: [],
    recentlyViewed: {
      'cust-1': ['drv-1', 'drv-2', 'drv-4'],
    },
    compareList: ['drv-1', 'drv-2'],
  };
}

export function ensureSeeded() {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (!existing) {
    const seed = createSeedDatabase();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
  try {
    return JSON.parse(existing);
  } catch {
    const seed = createSeedDatabase();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function getDb() {
  return ensureSeeded();
}

export function saveDb(nextDb) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDb));
  window.dispatchEvent(new CustomEvent('drivemate:db-updated'));
  return nextDb;
}

export function updateDb(updater) {
  const current = getDb();
  const updated = updater(current);
  return saveDb(updated);
}

export function resetDb() {
  const seed = createSeedDatabase();
  saveDb(seed);
  return seed;
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(sessionUser, remember = true) {
  const payload = JSON.stringify(sessionUser);
  if (remember) {
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function pushNotification(db, { userId, role, title, message, type = 'system' }) {
  const item = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId,
    role,
    title,
    message,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(item);
  return item;
}
