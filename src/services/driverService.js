import api, { USE_MOCK_API } from './api';
import { getDb, pushNotification, updateDb } from './storageService';
import { getTimeSlotFromTime } from '../utils/formatters';
import {
  ensureApprovedDriversSynced,
  ensureDriverDashboardSynced,
  ensureDriverDetailSynced,
  getSyncStatus,
  liveStore,
} from './backendSync';

export function getApprovedDriversSyncStatus() {
  if (USE_MOCK_API) return { loading: false, error: '', hasLoaded: true };
  return getSyncStatus('approvedDrivers');
}

export function getDriverDetailSyncStatus(driverId) {
  if (USE_MOCK_API) return { loading: false, error: '', hasLoaded: true };
  return getSyncStatus(`driver_${driverId}`);
}

export function getDriverDashboardSyncStatus() {
  if (USE_MOCK_API) return { loading: false, error: '', hasLoaded: true };
  return getSyncStatus('driverDash');
}

export function retryDriverDashboardSync() {
  if (!USE_MOCK_API) ensureDriverDashboardSynced(true);
}

export function retryApprovedDriversSync() {
  if (!USE_MOCK_API) ensureApprovedDriversSynced(true);
}

export function retryDriverDetailSync(driverId) {
  if (!USE_MOCK_API && driverId) ensureDriverDetailSynced(driverId, true);
}

export async function fetchProtectedDocumentUrl(driverProfileId, docType) {
  const blob = await api.get(`/drivers/documents/${driverProfileId}/${docType}`, {
    responseType: 'blob',
  });
  if (!(blob instanceof Blob)) {
    throw new Error('Server returned an unexpected response while loading the document.');
  }
  const blobUrl = URL.createObjectURL(blob);
  return {
    url: blobUrl,
    mimeType: blob.type || 'application/octet-stream',
  };
}

export function searchApprovedDrivers({
  location = '',
  date = '',
  time = '',
  minExperience = 0,
  minRating = 0,
  maxRate = 5000,
  availability = 'All',
  sortBy = 'highest_rated',
} = {}) {
  const searchLoc = location.trim().toLowerCase();
  const requestedSlot = time ? getTimeSlotFromTime(time) : '';

  let sourceDrivers = [];
  let sourceBookings = [];

  if (!USE_MOCK_API) {
    ensureApprovedDriversSynced();
    sourceDrivers = liveStore.approvedDrivers || [];
    sourceBookings = liveStore.customerDashboard?.bookings || [];
  } else {
    const db = getDb();
    sourceDrivers = db.drivers;
    sourceBookings = db.bookings;
  }

  let results = sourceDrivers.filter((driver) => {
    if (driver.verificationStatus !== 'Approved') return false;
    if (driver.accountStatus !== 'Active') return false;

    if (date && driver.availability?.blockedDates?.includes(date)) {
      return false;
    }
    if (requestedSlot && driver.availability?.timeSlots?.length) {
      const hasSlot =
        driver.availability.timeSlots.includes(requestedSlot) ||
        driver.availability.timeSlots.includes('Full Day (24 Hrs)');
      if (!hasSlot) return false;
    }
    if (date && time) {
      const conflictingBooking = sourceBookings.some(
        (b) =>
          b.driverId === driver.id &&
          b.pickupDate === date &&
          ['Confirmed', 'Started'].includes(b.status) &&
          b.timeSlot === requestedSlot
      );
      if (conflictingBooking) return false;
    }

    if (searchLoc) {
      const haystack = `${driver.city} ${driver.name} ${(driver.specialties || []).join(' ')}`.toLowerCase();
      if (!haystack.includes(searchLoc)) return false;
    }

    if (Number(driver.experience) < Number(minExperience)) return false;
    if (Number(driver.rating) < Number(minRating)) return false;
    if (Number(driver.ratePerDay) > Number(maxRate)) return false;

    if (availability !== 'All' && driver.availabilityStatus !== availability) {
      return false;
    }

    return true;
  });

  if (sortBy === 'highest_rated') {
    results.sort((a, b) => b.rating - a.rating || b.completedTrips - a.completedTrips);
  } else if (sortBy === 'lowest_price') {
    results.sort((a, b) => a.ratePerDay - b.ratePerDay);
  } else if (sortBy === 'most_experienced') {
    results.sort((a, b) => b.experience - a.experience);
  }

  return results;
}

export function getFeaturedDrivers(limit = 4) {
  return searchApprovedDrivers({ sortBy: 'highest_rated' }).slice(0, limit);
}

export function getDriverById(driverId) {
  if (!USE_MOCK_API) {
    ensureDriverDetailSynced(driverId);
    const cached =
      liveStore.driverDetails[driverId] ||
      liveStore.approvedDrivers.find((d) => d.id === driverId || d.driverProfileId === driverId) ||
      (liveStore.driverDashboard?.driver?.id === driverId ? liveStore.driverDashboard.driver : null);

    if (!cached) return null;
    return {
      ...cached,
      reviews: cached.reviews || [],
      bookings: cached.bookings || [],
    };
  }

  const db = getDb();
  const driver = db.drivers.find((d) => d.id === driverId);
  if (!driver) return null;
  const reviews = db.reviews.filter((r) => r.driverId === driverId);
  const bookings = db.bookings.filter((b) => b.driverId === driverId);
  return { ...driver, reviews, bookings };
}

export async function updateDriverProfile(driverId, updates) {
  if (!USE_MOCK_API) {
    const res = await api.put('/drivers/me/profile', {
      ...updates,
      profileImage: updates.avatar,
      licenseNumber: updates.licenceNumber,
      description: updates.bio,
      dailyRate: updates.ratePerDay,
      tripBaseRate: updates.ratePerTrip,
    });
    ensureDriverDashboardSynced(true);
    ensureApprovedDriversSynced(true);
    return res.data?.driverProfile;
  }

  let updatedDriver = null;
  updateDb((draft) => {
    draft.drivers = draft.drivers.map((d) => {
      if (d.id === driverId) {
        updatedDriver = {
          ...d,
          name: updates.name ?? d.name,
          phone: updates.phone ?? d.phone,
          email: updates.email ?? d.email,
          city: updates.city ?? d.city,
          experience: updates.experience !== undefined ? Number(updates.experience) : d.experience,
          licenceNumber: updates.licenceNumber ?? d.licenceNumber,
          bio: updates.bio ?? d.bio,
          ratePerDay: updates.ratePerDay !== undefined ? Number(updates.ratePerDay) : d.ratePerDay,
          ratePerTrip: updates.ratePerTrip !== undefined ? Number(updates.ratePerTrip) : d.ratePerTrip,
          avatar: updates.avatar !== undefined ? updates.avatar : d.avatar,
          availabilityStatus: updates.availabilityStatus ?? d.availabilityStatus,
          languages: updates.languages ?? d.languages,
          transmissionTypes: updates.transmissionTypes ?? d.transmissionTypes,
        };
        return updatedDriver;
      }
      return d;
    });
    return draft;
  });
  return updatedDriver;
}

export async function uploadDriverDocument(driverId, docType, { file, fileName, previewUrl }) {
  if (!USE_MOCK_API) {
    const formData = new FormData();
    formData.append('docType', docType);
    if (file) {
      formData.append('document', file);
    }
    const res = await api.post('/drivers/me/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    ensureDriverDashboardSynced(true);
    return res.data?.driverProfile;
  }

  let updated = null;
  updateDb((draft) => {
    draft.drivers = draft.drivers.map((d) => {
      if (d.id !== driverId) return d;
      const nextDocs = {
        ...d.documents,
        [docType]: {
          status: 'Submitted',
          fileName,
          previewUrl,
          uploadedAt: new Date().toISOString().split('T')[0],
          rejectionReason: '',
        },
      };
      const nextVerification =
        d.verificationStatus === 'Rejected' ? 'Pending Verification' : d.verificationStatus;
      updated = {
        ...d,
        documents: nextDocs,
        verificationStatus: nextVerification,
      };
      return updated;
    });
    pushNotification(draft, {
      userId: 'admin-1',
      role: 'admin',
      title: 'Driver Document Uploaded',
      message: `Driver ${updated?.name || driverId} uploaded ${docType === 'licence' ? 'Driving Licence' : 'Identity Proof'} for review.`,
      type: 'verification',
    });
    return draft;
  });
  return updated;
}

export async function updateDriverAvailability(driverId, { blockedDates, timeSlots, availabilityStatus }) {
  if (!USE_MOCK_API) {
    const res = await api.put('/drivers/me/availability', {
      blockedDates,
      timeSlots,
      availabilityStatus,
    });
    ensureDriverDashboardSynced(true);
    ensureApprovedDriversSynced(true);
    return res.data?.availability;
  }

  let updated = null;
  updateDb((draft) => {
    draft.drivers = draft.drivers.map((d) => {
      if (d.id !== driverId) return d;
      updated = {
        ...d,
        availabilityStatus: availabilityStatus ?? d.availabilityStatus,
        availability: {
          blockedDates: blockedDates ?? d.availability?.blockedDates ?? [],
          timeSlots: timeSlots ?? d.availability?.timeSlots ?? [],
        },
      };
      return updated;
    });
    return draft;
  });
  return updated;
}

export function getDriverDashboardData(driverId) {
  if (!USE_MOCK_API) {
    ensureDriverDashboardSynced();
    return (
      liveStore.driverDashboard || {
        driver: null,
        bookings: [],
        reviews: [],
        payments: [],
        notifications: [],
        totalEarnings: 0,
        monthlyEarnings: 0,
        currentMonthLabel: '',
        monthlySeries: [],
      }
    );
  }

  const db = getDb();
  const driver = db.drivers.find((d) => d.id === driverId);
  const bookings = db.bookings
    .filter((b) => b.driverId === driverId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const reviews = db.reviews
    .filter((r) => r.driverId === driverId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const payments = db.payments
    .filter((p) => p.driverId === driverId)
    .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate));
  const notifications = db.notifications
    .filter((n) => n.userId === driverId && n.role === 'driver')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const totalEarnings = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  return {
    driver,
    bookings,
    reviews,
    payments,
    notifications,
    totalEarnings,
    monthlyEarnings: 0,
    currentMonthLabel: new Date().toLocaleString('en-US', { month: 'short' }),
    monthlySeries: [],
  };
}
