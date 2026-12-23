import api, { USE_MOCK_API } from './api';
import { getDb, pushNotification, updateDb } from './storageService';
import {
  ensureApprovedDriversSynced,
  ensureCustomerDashboardSynced,
  ensureDriverDashboardSynced,
  ensureAdminDashboardSynced,
  getSyncStatus,
  getUiPrefs,
  liveStore,
  saveUiPrefs,
} from './backendSync';

export function getCustomerSyncStatus() {
  if (USE_MOCK_API) return { loading: false, error: '', hasLoaded: true };
  return getSyncStatus('customerDash');
}

export function retryCustomerSync() {
  if (!USE_MOCK_API) ensureCustomerDashboardSynced(true);
}

export async function changeCustomerPassword({ currentPassword, newPassword }) {
  if (!USE_MOCK_API) {
    await api.patch('/customers/change-password', { currentPassword, newPassword });
    return true;
  }
  throw new Error('Password changes require live backend mode.');
}

export function getCustomerDashboardData(customerId) {
  if (!USE_MOCK_API) {
    ensureCustomerDashboardSynced();
    ensureApprovedDriversSynced();
    const dash = liveStore.customerDashboard || {
      customer: null,
      bookings: [],
      vehicles: [],
      payments: [],
      reviews: [],
      notifications: [],
    };
    const prefs = getUiPrefs();
    const viewedIds = prefs.recentlyViewed?.[customerId] || [];
    const recentlyViewedDrivers = viewedIds
      .map((id) => liveStore.approvedDrivers.find((d) => d.id === id))
      .filter(Boolean);
    return { ...dash, recentlyViewedDrivers };
  }

  const db = getDb();
  const customer = db.customers.find((c) => c.id === customerId);
  const bookings = db.bookings
    .filter((b) => b.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const vehicles = db.vehicles.filter((v) => v.customerId === customerId);
  const payments = db.payments
    .filter((p) => p.customerId === customerId)
    .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate));
  const reviews = db.reviews
    .filter((r) => r.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const notifications = db.notifications
    .filter((n) => n.userId === customerId && n.role === 'customer')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const viewedIds = db.recentlyViewed?.[customerId] || [];
  const recentlyViewedDrivers = viewedIds
    .map((id) => db.drivers.find((d) => d.id === id && d.verificationStatus === 'Approved'))
    .filter(Boolean);

  return {
    customer,
    bookings,
    vehicles,
    payments,
    reviews,
    notifications,
    recentlyViewedDrivers,
  };
}

export function trackDriverView(customerId, driverId) {
  if (!customerId || !driverId) return;
  if (!USE_MOCK_API) {
    const prefs = getUiPrefs();
    const existing = prefs.recentlyViewed?.[customerId] || [];
    const next = [driverId, ...existing.filter((id) => id !== driverId)].slice(0, 4);
    saveUiPrefs({
      ...prefs,
      recentlyViewed: { ...prefs.recentlyViewed, [customerId]: next },
    });
    return;
  }

  updateDb((draft) => {
    const existing = draft.recentlyViewed?.[customerId] || [];
    const next = [driverId, ...existing.filter((id) => id !== driverId)].slice(0, 4);
    draft.recentlyViewed = {
      ...draft.recentlyViewed,
      [customerId]: next,
    };
    return draft;
  });
}

export function getCompareIds() {
  if (!USE_MOCK_API) {
    return getUiPrefs().compareList || [];
  }
  const db = getDb();
  return db.compareList || [];
}

export function toggleCompareDriver(driverId) {
  if (!USE_MOCK_API) {
    const prefs = getUiPrefs();
    const current = prefs.compareList || [];
    if (current.includes(driverId)) {
      const next = current.filter((id) => id !== driverId);
      saveUiPrefs({ ...prefs, compareList: next });
      return { list: next, added: false, error: '' };
    }
    if (current.length >= 3) {
      return { list: current, added: false, error: 'You can compare up to 3 drivers at a time.' };
    }
    const next = [...current, driverId];
    saveUiPrefs({ ...prefs, compareList: next });
    return { list: next, added: true, error: '' };
  }

  let result = { list: [], added: false, error: '' };
  updateDb((draft) => {
    const current = draft.compareList || [];
    if (current.includes(driverId)) {
      const next = current.filter((id) => id !== driverId);
      draft.compareList = next;
      result = { list: next, added: false, error: '' };
      return draft;
    }
    if (current.length >= 3) {
      result = { list: current, added: false, error: 'You can compare up to 3 drivers at a time.' };
      return draft;
    }
    const next = [...current, driverId];
    draft.compareList = next;
    result = { list: next, added: true, error: '' };
    return draft;
  });
  return result;
}

export function clearCompareList() {
  if (!USE_MOCK_API) {
    const prefs = getUiPrefs();
    saveUiPrefs({ ...prefs, compareList: [] });
    return;
  }
  updateDb((draft) => {
    draft.compareList = [];
    return draft;
  });
}

export async function updateCustomerProfile(customerId, updates) {
  if (!USE_MOCK_API) {
    const res = await api.put('/customers/profile', {
      ...updates,
      profileImage: updates.avatar,
    });
    ensureCustomerDashboardSynced(true);
    return res.data?.customer;
  }

  let updated = null;
  updateDb((draft) => {
    draft.customers = draft.customers.map((c) => {
      if (c.id !== customerId) return c;
      updated = {
        ...c,
        name: updates.name ?? c.name,
        phone: updates.phone ?? c.phone,
        city: updates.city ?? c.city,
        address: updates.address ?? c.address,
        avatar: updates.avatar !== undefined ? updates.avatar : c.avatar,
        preferences: updates.preferences ? { ...c.preferences, ...updates.preferences } : c.preferences,
      };
      return updated;
    });
    return draft;
  });
  return updated;
}

export async function addVehicle(customerId, vehicleData) {
  if (!USE_MOCK_API) {
    const res = await api.post('/customers/vehicles', vehicleData);
    ensureCustomerDashboardSynced(true);
    return res.data?.vehicle;
  }

  const newVehicle = {
    id: `veh-${Date.now()}`,
    customerId,
    brand: vehicleData.brand.trim(),
    model: vehicleData.model.trim(),
    registrationNumber: vehicleData.registrationNumber.trim().toUpperCase(),
    vehicleType: vehicleData.vehicleType,
    fuelType: vehicleData.fuelType,
    transmission: vehicleData.transmission || 'Manual',
    seatingCapacity: Number(vehicleData.seatingCapacity) || 5,
    color: vehicleData.color?.trim() || 'Metallic Silver',
  };
  updateDb((draft) => {
    draft.vehicles.unshift(newVehicle);
    return draft;
  });
  return newVehicle;
}

export async function updateVehicle(vehicleId, updates) {
  if (!USE_MOCK_API) {
    const res = await api.put(`/customers/vehicles/${vehicleId}`, updates);
    ensureCustomerDashboardSynced(true);
    return res.data?.vehicle;
  }

  let updated = null;
  updateDb((draft) => {
    draft.vehicles = draft.vehicles.map((v) => {
      if (v.id !== vehicleId) return v;
      updated = {
        ...v,
        ...updates,
        registrationNumber: (updates.registrationNumber || v.registrationNumber).trim().toUpperCase(),
        seatingCapacity: Number(updates.seatingCapacity || v.seatingCapacity),
      };
      return updated;
    });
    return draft;
  });
  return updated;
}

export async function deleteVehicle(vehicleId) {
  if (!USE_MOCK_API) {
    await api.delete(`/customers/vehicles/${vehicleId}`);
    ensureCustomerDashboardSynced(true);
    return;
  }

  updateDb((draft) => {
    draft.vehicles = draft.vehicles.filter((v) => v.id !== vehicleId);
    return draft;
  });
}

export async function processSimulatedPayment({ bookingId, customerId, method = 'UPI', outcome = 'paid' }) {
  if (!USE_MOCK_API) {
    const foundBooking = liveStore.customerDashboard?.bookings?.find(
      (b) => b.id === bookingId || b._id === bookingId
    );
    const mongoBookingId = foundBooking?._id || bookingId;
    const res = await api.post('/payments/simulate', {
      bookingId: mongoBookingId,
      paymentMethod: method,
      outcome,
    });
    ensureCustomerDashboardSynced(true);
    return res.data?.payment;
  }

  let paymentRecord = null;
  updateDb((draft) => {
    const booking = draft.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found.');

    booking.paymentStatus = 'Paid';
    const existingPay = draft.payments.find((p) => p.bookingId === bookingId);
    if (existingPay) {
      existingPay.status = 'Paid';
      existingPay.method = method;
      existingPay.transactionDate = new Date().toISOString();
      paymentRecord = existingPay;
    } else {
      paymentRecord = {
        id: `PAY-${Math.floor(5100 + Math.random() * 4800)}`,
        bookingId: booking.id,
        customerId,
        customerName: booking.customerName,
        driverId: booking.driverId,
        driverName: booking.driverName,
        amount: booking.estimatedCharges,
        method,
        status: 'Paid',
        transactionDate: new Date().toISOString(),
      };
      draft.payments.unshift(paymentRecord);
    }

    pushNotification(draft, {
      userId: customerId,
      role: 'customer',
      title: 'Simulated Payment Successful',
      message: `Payment ${paymentRecord.id} for booking ${booking.id} (${method}) marked Paid.`,
      type: 'payment',
    });
    return draft;
  });
  return paymentRecord;
}

export async function submitReview({ bookingId, customerId, rating, comment }) {
  if (!USE_MOCK_API) {
    const foundBooking = liveStore.customerDashboard?.bookings?.find(
      (b) => b.id === bookingId || b._id === bookingId
    );
    const mongoBookingId = foundBooking?._id || bookingId;
    const res = await api.post('/reviews', { bookingId: mongoBookingId, rating, comment });
    ensureCustomerDashboardSynced(true);
    ensureApprovedDriversSynced(true);
    return res.data?.review;
  }

  let newReview = null;
  updateDb((draft) => {
    const booking = draft.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found.');

    const customer = draft.customers.find((c) => c.id === customerId);
    newReview = {
      id: `rev-${Date.now()}`,
      bookingId: booking.id,
      customerId,
      customerName: customer?.name || booking.customerName,
      driverId: booking.driverId,
      driverName: booking.driverName,
      rating: Number(rating),
      comment: comment.trim(),
      createdAt: new Date().toISOString().split('T')[0],
    };

    draft.reviews.unshift(newReview);
    booking.reviewed = true;

    const driverReviews = draft.reviews.filter((r) => r.driverId === booking.driverId);
    const avg =
      driverReviews.reduce((sum, r) => sum + Number(r.rating), 0) /
      Math.max(driverReviews.length, 1);

    draft.drivers = draft.drivers.map((d) =>
      d.id === booking.driverId
        ? { ...d, rating: Number(avg.toFixed(1)), reviewCount: driverReviews.length }
        : d
    );

    pushNotification(draft, {
      userId: booking.driverId,
      role: 'driver',
      title: `New ${rating}-Star Customer Review`,
      message: `${newReview.customerName} rated your trip ${booking.id} ${rating}/5 stars.`,
      type: 'booking',
    });

    return draft;
  });
  return newReview;
}

export async function markNotificationsRead(userId, role) {
  if (!USE_MOCK_API) {
    await api.patch('/notifications/read-all');
    if (role === 'customer') ensureCustomerDashboardSynced(true);
    else if (role === 'driver') ensureDriverDashboardSynced(true);
    else if (role === 'admin') ensureAdminDashboardSynced(true);
    return;
  }

  updateDb((draft) => {
    draft.notifications = draft.notifications.map((n) =>
      n.userId === userId && n.role === role ? { ...n, read: true } : n
    );
    return draft;
  });
}

export async function markSingleNotificationRead(notificationId, role) {
  if (!USE_MOCK_API) {
    await api.patch(`/notifications/${notificationId}/read`);
    if (role === 'customer') ensureCustomerDashboardSynced(true);
    else if (role === 'driver') ensureDriverDashboardSynced(true);
    else if (role === 'admin') ensureAdminDashboardSynced(true);
    return;
  }

  updateDb((draft) => {
    draft.notifications = draft.notifications.map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    return draft;
  });
}
