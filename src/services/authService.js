import api, { USE_MOCK_API, clearAuthToken, getAuthToken, setAuthToken } from './api';
import {
  clearSession,
  ensureSeeded,
  getDb,
  getSession,
  pushNotification,
  setSession,
  updateDb,
} from './storageService';
import { clearLiveStore, normalizeUser } from './backendSync';

let currentBackendUser = null;

export async function login({ email, password, remember = true }) {
  if (!USE_MOCK_API) {
    const res = await api.post('/auth/login', { email, password });
    const { token, user, driverProfile } = res.data || {};
    setAuthToken(token, remember);
    currentBackendUser = normalizeUser(user, driverProfile);
    clearLiveStore();
    return currentBackendUser;
  }

  ensureSeeded();
  const db = getDb();
  const normalizedEmail = String(email || '').trim().toLowerCase();

  const admin = db.admins.find((a) => a.email.toLowerCase() === normalizedEmail);
  const customer = db.customers.find((c) => c.email.toLowerCase() === normalizedEmail);
  const driver = db.drivers.find((d) => d.email.toLowerCase() === normalizedEmail);

  const account = admin || customer || driver;
  if (!account || account.password !== password) {
    throw new Error('Invalid email or password. Check the demo credentials below.');
  }

  if (account.status === 'Blocked' || account.accountStatus === 'Blocked') {
    throw new Error('This account has been suspended by the administrator.');
  }

  const sessionPayload = {
    id: account.id,
    role: account.role,
    name: account.name,
    email: account.email,
  };
  setSession(sessionPayload, remember);
  return sanitizeUser(account);
}

export async function registerCustomer(payload) {
  if (!USE_MOCK_API) {
    const res = await api.post('/auth/register/customer', payload);
    const { token, user } = res.data || {};
    setAuthToken(token, true);
    currentBackendUser = normalizeUser(user);
    clearLiveStore();
    return currentBackendUser;
  }

  const db = getDb();
  const emailLower = payload.email.trim().toLowerCase();
  const exists = [...db.customers, ...db.drivers, ...db.admins].some(
    (u) => u.email.toLowerCase() === emailLower
  );
  if (exists) {
    throw new Error('An account with this email already exists.');
  }

  const newCustomer = {
    id: `cust-${Date.now()}`,
    name: payload.name.trim(),
    email: emailLower,
    phone: payload.phone.trim(),
    password: payload.password,
    role: 'customer',
    status: 'Active',
    city: payload.city?.trim() || 'Mumbai',
    address: '',
    joinedDate: new Date().toISOString().split('T')[0],
    avatar: '',
    preferences: {
      emailAlerts: true,
      smsAlerts: true,
      preferredTripType: 'Outstation',
      emergencyContact: '',
    },
  };

  updateDb((draft) => {
    draft.customers.unshift(newCustomer);
    pushNotification(draft, {
      userId: newCustomer.id,
      role: 'customer',
      title: 'Welcome to DriveMate!',
      message: 'Add your personal car in My Vehicles and book a verified professional driver anytime.',
      type: 'system',
    });
    pushNotification(draft, {
      userId: 'admin-1',
      role: 'admin',
      title: 'New Customer Registered',
      message: `${newCustomer.name} joined DriveMate as a Customer.`,
      type: 'system',
    });
    return draft;
  });

  setSession({ id: newCustomer.id, role: 'customer', name: newCustomer.name, email: newCustomer.email }, true);
  return sanitizeUser(newCustomer);
}

export async function registerDriver(payload) {
  if (!USE_MOCK_API) {
    const res = await api.post('/auth/register/driver', {
      ...payload,
      licenseNumber: payload.licenceNumber || payload.licenseNumber,
    });
    const { token, user, driverProfile } = res.data || {};
    setAuthToken(token, true);
    currentBackendUser = normalizeUser(user, driverProfile);
    clearLiveStore();
    return currentBackendUser;
  }

  const db = getDb();
  const emailLower = payload.email.trim().toLowerCase();
  const exists = [...db.customers, ...db.drivers, ...db.admins].some(
    (u) => u.email.toLowerCase() === emailLower
  );
  if (exists) {
    throw new Error('An account with this email already exists.');
  }

  const newDriver = {
    id: `drv-${Date.now()}`,
    name: payload.name.trim(),
    email: emailLower,
    phone: payload.phone.trim(),
    password: payload.password,
    role: 'driver',
    city: payload.city.trim(),
    experience: Number(payload.experience) || 1,
    licenceNumber: payload.licenceNumber.trim().toUpperCase(),
    bio: 'Registered professional driver awaiting administrator verification.',
    verificationStatus: 'Pending Verification',
    rejectionReason: '',
    accountStatus: 'Active',
    availabilityStatus: 'Available',
    ratePerDay: 1200,
    ratePerTrip: 800,
    rating: 0,
    reviewCount: 0,
    completedTrips: 0,
    languages: ['English', 'Hindi'],
    transmissionTypes: ['Manual', 'Automatic'],
    specialties: ['City & Outstation'],
    joinedDate: new Date().toISOString().split('T')[0],
    avatar: '',
    documents: {
      licence: {
        status: 'Not Submitted',
        fileName: '',
        previewUrl: '',
        uploadedAt: '',
        rejectionReason: '',
      },
      identity: {
        status: 'Not Submitted',
        fileName: '',
        previewUrl: '',
        uploadedAt: '',
        rejectionReason: '',
      },
    },
    availability: {
      blockedDates: [],
      timeSlots: [
        'Morning (6 AM - 12 PM)',
        'Afternoon (12 PM - 6 PM)',
        'Evening (6 PM - 11 PM)',
        'Full Day (24 Hrs)',
      ],
    },
  };

  updateDb((draft) => {
    draft.drivers.unshift(newDriver);
    pushNotification(draft, {
      userId: newDriver.id,
      role: 'driver',
      title: 'Application Received — Pending Verification',
      message: 'Please upload your Driving Licence and Identity Proof in the Documents tab for admin approval.',
      type: 'verification',
    });
    pushNotification(draft, {
      userId: 'admin-1',
      role: 'admin',
      title: 'New Driver Pending Verification',
      message: `${newDriver.name} (${newDriver.city}) registered as a driver and awaits document review.`,
      type: 'verification',
    });
    return draft;
  });

  setSession({ id: newDriver.id, role: 'driver', name: newDriver.name, email: newDriver.email }, true);
  return sanitizeUser(newDriver);
}

export async function fetchSessionUserFromBackend() {
  if (USE_MOCK_API) {
    return getCurrentSessionUser();
  }
  const token = getAuthToken();
  if (!token) {
    currentBackendUser = null;
    return null;
  }
  try {
    const res = await api.get('/auth/me');
    const { user, driverProfile } = res.data || {};
    currentBackendUser = normalizeUser(user, driverProfile);
    return currentBackendUser;
  } catch {
    clearAuthToken();
    currentBackendUser = null;
    return null;
  }
}

export function getCurrentSessionUser() {
  if (!USE_MOCK_API) {
    return currentBackendUser;
  }

  ensureSeeded();
  const session = getSession();
  if (!session) return null;
  const db = getDb();

  let user = null;
  if (session.role === 'customer') {
    user = db.customers.find((c) => c.id === session.id);
  } else if (session.role === 'driver') {
    user = db.drivers.find((d) => d.id === session.id);
  } else if (session.role === 'admin') {
    user = db.admins.find((a) => a.id === session.id);
  }

  if (!user || user.status === 'Blocked' || user.accountStatus === 'Blocked') {
    clearSession();
    return null;
  }
  return sanitizeUser(user);
}

export function logout() {
  clearSession();
  clearAuthToken();
  currentBackendUser = null;
  clearLiveStore();
}

export async function requestPasswordReset(email) {
  if (!USE_MOCK_API) {
    const res = await api.post('/auth/forgot-password', { email });
    return { message: res.message };
  }
  const db = getDb();
  const normalized = String(email || '').trim().toLowerCase();
  const exists = [...db.customers, ...db.drivers, ...db.admins].some(
    (u) => u.email.toLowerCase() === normalized
  );
  if (!exists) {
    throw new Error('No account found with that email address.');
  }
  return {
    message: `Demo reset link sent to ${normalized}. Use demo password "password123" to sign in.`,
  };
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}
