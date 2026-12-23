import api from './api';

const UI_PREFS_KEY = 'drivemate_ui_prefs_v1';

// In-memory snapshot synced from backend REST APIs (never persists sensitive data to LocalStorage)
export const liveStore = {
  approvedDrivers: [],
  driverDetails: {},
  customerDashboard: null,
  driverDashboard: null,
  adminDashboard: null,
  lastFetched: {},
  syncStatus: {},
};

let inflight = {};

export function getSyncStatus(key) {
  return liveStore.syncStatus[key] || { loading: false, error: '', hasLoaded: false };
}

export function emitSync() {
  window.dispatchEvent(new CustomEvent('drivemate:db-updated'));
}

export function getUiPrefs() {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    return raw ? JSON.parse(raw) : { compareList: [], recentlyViewed: {} };
  } catch {
    return { compareList: [], recentlyViewed: {} };
  }
}

export function saveUiPrefs(prefs) {
  localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  emitSync();
}

export function mapVerificationStatus(val) {
  if (val === 'approved' || val === 'Approved') return 'Approved';
  if (val === 'rejected' || val === 'Rejected') return 'Rejected';
  return 'Pending Verification';
}

export function mapAvailabilityStatus(val) {
  if (val === 'busy' || val === 'Busy') return 'Busy';
  if (val === 'on_leave' || val === 'On Leave') return 'On Leave';
  return 'Available';
}

export function mapDocStatus(val) {
  if (val === 'approved' || val === 'Approved') return 'Approved';
  if (val === 'submitted' || val === 'Submitted') return 'Submitted';
  if (val === 'rejected' || val === 'Rejected') return 'Rejected';
  return 'Not Submitted';
}

export function mapBookingStatus(val) {
  const map = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    started: 'Started',
    completed: 'Completed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  };
  return map[String(val || '').toLowerCase()] || val || 'Pending';
}

export function mapPaymentStatus(val) {
  const map = {
    pending: 'Pending',
    paid: 'Paid',
    failed: 'Failed',
    refunded: 'Refunded',
  };
  return map[String(val || '').toLowerCase()] || val || 'Pending';
}

export function mapTripTypeLabel(val) {
  const map = {
    'one-way': 'One Way',
    'round-trip': 'Round Trip',
    local: 'Local',
    outstation: 'Outstation',
  };
  return map[String(val || '').toLowerCase()] || val || 'Outstation';
}

export function mapComplaintStatus(val) {
  const map = {
    open: 'Open',
    'in-progress': 'In Review',
    in_review: 'In Review',
    resolved: 'Resolved',
    closed: 'Closed',
  };
  return map[String(val || '').toLowerCase()] || val || 'Open';
}

export function normalizeUser(user, driverProfile = null) {
  if (!user) return null;
  const normalized = {
    id: user._id || user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    city: user.city || 'Mumbai',
    address: user.address || '',
    avatar: user.profileImage || user.avatar || '',
    status: user.isActive === false ? 'Blocked' : 'Active',
    joinedDate: user.createdAt ? String(user.createdAt).split('T')[0] : '',
    preferences: user.preferences || {
      emailAlerts: true,
      smsAlerts: true,
      preferredTripType: 'Outstation',
      emergencyContact: '',
    },
  };
  if (driverProfile) {
    normalized.driverProfileId = driverProfile._id;
    normalized.verificationStatus = mapVerificationStatus(driverProfile.verificationStatus);
    normalized.licenceNumber = driverProfile.licenseNumber;
    normalized.experience = driverProfile.experience;
  }
  return normalized;
}

export function normalizeDriverProfile(profile) {
  if (!profile) return null;
  const userObj = profile.user && typeof profile.user === 'object' ? profile.user : {};
  const userId = userObj._id || profile.user || profile._id;

  return {
    id: userId,
    driverProfileId: profile._id,
    name: userObj.name || profile.name || 'Driver',
    email: userObj.email || '',
    phone: userObj.phone || '',
    role: 'driver',
    city: profile.city || userObj.city || '',
    experience: Number(profile.experience) || 0,
    licenceNumber: profile.licenseNumber || '',
    bio: profile.description || '',
    verificationStatus: mapVerificationStatus(profile.verificationStatus),
    rejectionReason: profile.rejectionReason || '',
    accountStatus: userObj.isActive === false ? 'Blocked' : 'Active',
    availabilityStatus: mapAvailabilityStatus(profile.availability?.status),
    ratePerDay: Number(profile.dailyRate) || 1300,
    ratePerTrip: Number(profile.tripBaseRate) || 850,
    hourlyRate: Number(profile.hourlyRate) || 180,
    rating: Number(profile.averageRating) || 0,
    reviewCount: Number(profile.totalReviews) || 0,
    completedTrips: Number(profile.totalTrips) || 0,
    languages: profile.languages || ['English', 'Hindi'],
    transmissionTypes: profile.transmissionTypes || ['Manual', 'Automatic'],
    specialties: profile.specialties || [],
    joinedDate: userObj.createdAt ? String(userObj.createdAt).split('T')[0] : '',
    avatar: userObj.profileImage || '',
    documents: {
      licence: {
        status: mapDocStatus(profile.licenseDocument?.status),
        fileName: profile.licenseDocument?.fileName || '',
        hasFile: Boolean(profile.licenseDocument?.hasFile || profile.licenseDocument?.filePath),
        mimeType: profile.licenseDocument?.mimeType || '',
        previewUrl: '',
        uploadedAt: profile.licenseDocument?.uploadedAt
          ? String(profile.licenseDocument.uploadedAt).split('T')[0]
          : '',
        rejectionReason: profile.licenseDocument?.rejectionReason || '',
      },
      identity: {
        status: mapDocStatus(profile.identityDocument?.status),
        fileName: profile.identityDocument?.fileName || '',
        hasFile: Boolean(profile.identityDocument?.hasFile || profile.identityDocument?.filePath),
        mimeType: profile.identityDocument?.mimeType || '',
        previewUrl: '',
        uploadedAt: profile.identityDocument?.uploadedAt
          ? String(profile.identityDocument.uploadedAt).split('T')[0]
          : '',
        rejectionReason: profile.identityDocument?.rejectionReason || '',
      },
    },
    availability: {
      blockedDates: profile.availability?.blockedDates || [],
      timeSlots: profile.availability?.timeSlots || [],
    },
  };
}

export function normalizeVehicle(v) {
  return {
    id: v._id || v.id,
    customerId: v.owner?._id || v.owner || v.customerId,
    brand: v.brand,
    model: v.model,
    registrationNumber: v.registrationNumber,
    vehicleType: v.vehicleType,
    fuelType: v.fuelType,
    transmission: v.transmission || 'Manual',
    seatingCapacity: v.seatingCapacity || 5,
    color: v.color || 'Metallic Silver',
  };
}

export function normalizeBooking(b) {
  const veh = b.vehicle && typeof b.vehicle === 'object' ? b.vehicle : null;
  const cust = b.customer && typeof b.customer === 'object' ? b.customer : null;
  const drv = b.driver && typeof b.driver === 'object' ? b.driver : null;

  return {
    id: b.bookingCode || b._id,
    _id: b._id,
    customerId: cust?._id || b.customer,
    customerName: cust?.name || 'Customer',
    driverId: drv?._id || b.driver,
    driverName: drv?.name || 'Driver',
    vehicleId: veh?._id || b.vehicle,
    vehicleSummary: veh ? `${veh.brand} ${veh.model} (${veh.registrationNumber})` : 'Personal Car',
    pickupLocation: b.pickupLocation,
    destination: b.destination,
    pickupCoords: b.pickupCoords || null,
    destinationCoords: b.destinationCoords || null,
    distance: Number(b.distance) || 50,
    pickupDate: b.travelDate,
    pickupTime: b.pickupTime,
    timeSlot: b.timeSlot || '',
    tripType: mapTripTypeLabel(b.tripType),
    durationDays: b.estimatedDuration || 1,
    estimatedCharges: b.fare || 0,
    additionalInstructions: b.specialInstructions || '',
    status: mapBookingStatus(b.bookingStatus),
    rejectionReason: b.rejectionReason || '',
    paymentStatus: mapPaymentStatus(b.paymentStatus),
    createdAt: b.createdAt,
    reviewed: Boolean(b.isReviewed),
  };
}

export function normalizePayment(p) {
  const bk = p.booking && typeof p.booking === 'object' ? p.booking : null;
  const cust = p.customer && typeof p.customer === 'object' ? p.customer : null;
  const drv = p.driver && typeof p.driver === 'object' ? p.driver : null;
  return {
    id: p.transactionId || p._id,
    _id: p._id,
    bookingId: bk?.bookingCode || bk?._id || p.booking,
    bookingMongoId: bk?._id || p.booking,
    customerId: cust?._id || p.customer,
    customerName: cust?.name || 'Customer',
    driverId: drv?._id || p.driver,
    driverName: drv?.name || 'Driver',
    amount: p.amount,
    method: p.paymentMethod || 'Pending',
    status: mapPaymentStatus(p.paymentStatus),
    transactionDate: p.paymentDate || p.createdAt,
  };
}

export function normalizeReview(r) {
  const bk = r.booking && typeof r.booking === 'object' ? r.booking : null;
  const cust = r.customer && typeof r.customer === 'object' ? r.customer : null;
  const drv = r.driver && typeof r.driver === 'object' ? r.driver : null;
  return {
    id: r._id,
    bookingId: bk?.bookingCode || r.booking,
    customerId: cust?._id || r.customer,
    customerName: cust?.name || 'Customer',
    driverId: drv?._id || r.driver,
    driverName: drv?.name || 'Driver',
    rating: r.rating,
    comment: r.comment || '',
    createdAt: r.createdAt ? String(r.createdAt).split('T')[0] : '',
  };
}

export function normalizeNotification(n) {
  return {
    id: n._id,
    userId: n.recipient,
    title: n.title,
    message: n.message,
    type: n.type || 'system',
    read: Boolean(n.isRead),
    createdAt: n.createdAt,
  };
}

export function normalizeComplaint(c) {
  const cust = c.customer && typeof c.customer === 'object' ? c.customer : null;
  const bk = c.booking && typeof c.booking === 'object' ? c.booking : null;
  return {
    id: c.complaintCode || c._id,
    _id: c._id,
    bookingId: bk?.bookingCode || 'General',
    reporterId: cust?._id || c.customer,
    reporterName: cust?.name || 'Customer',
    reporterRole: 'Customer',
    subject: c.subject,
    description: c.description,
    category: c.category || 'Service',
    priority: c.priority || 'Medium',
    status: mapComplaintStatus(c.status),
    adminNotes: c.adminResponse || '',
    createdAt: c.createdAt,
    resolvedAt: c.resolvedAt || '',
  };
}

function scheduleFetch(key, fetcher) {
  const last = liveStore.lastFetched[key] || 0;
  if (inflight[key] || Date.now() - last < 1200) return;

  liveStore.syncStatus[key] = {
    loading: true,
    error: '',
    hasLoaded: Boolean(liveStore.syncStatus[key]?.hasLoaded),
  };

  inflight[key] = fetcher()
    .then(() => {
      liveStore.lastFetched[key] = Date.now();
      liveStore.syncStatus[key] = { loading: false, error: '', hasLoaded: true };
    })
    .catch((err) => {
      liveStore.lastFetched[key] = Date.now();
      liveStore.syncStatus[key] = {
        loading: false,
        error: err?.message || 'Unable to connect to DriveMate server.',
        hasLoaded: true,
      };
    })
    .finally(() => {
      delete inflight[key];
      emitSync();
    });
}

export function ensureApprovedDriversSynced(force = false) {
  if (force) liveStore.lastFetched.approvedDrivers = 0;
  scheduleFetch('approvedDrivers', async () => {
    const res = await api.get('/drivers');
    liveStore.approvedDrivers = (res.data?.drivers || []).map(normalizeDriverProfile);
  });
}

export function ensureDriverDetailSynced(driverId, force = false) {
  if (!driverId) return;
  const key = `driver_${driverId}`;
  if (force) liveStore.lastFetched[key] = 0;
  scheduleFetch(key, async () => {
    const res = await api.get(`/drivers/${driverId}`);
    const drv = normalizeDriverProfile(res.data?.driver);
    if (drv) {
      drv.reviews = (res.data?.reviews || []).map(normalizeReview);
      liveStore.driverDetails[driverId] = drv;
    }
  });
}

export function ensureCustomerDashboardSynced(force = false) {
  if (force) liveStore.lastFetched.customerDash = 0;
  scheduleFetch('customerDash', async () => {
    const res = await api.get('/customers/dashboard');
    const d = res.data || {};
    liveStore.customerDashboard = {
      customer: normalizeUser(d.customer),
      bookings: (d.bookings || []).map(normalizeBooking),
      vehicles: (d.vehicles || []).map(normalizeVehicle),
      payments: (d.payments || []).map(normalizePayment),
      reviews: (d.reviews || []).map(normalizeReview),
      notifications: (d.notifications || []).map(normalizeNotification),
    };
  });
}

export function ensureDriverDashboardSynced(force = false) {
  if (force) liveStore.lastFetched.driverDash = 0;
  scheduleFetch('driverDash', async () => {
    const res = await api.get('/drivers/me/dashboard');
    const d = res.data || {};
    const driver = normalizeDriverProfile(d.driverProfile);
    if (driver) {
      liveStore.driverDetails[driver.id] = driver;
    }
    liveStore.driverDashboard = {
      driver,
      bookings: (d.bookings || []).map(normalizeBooking),
      reviews: (d.reviews || []).map(normalizeReview),
      payments: (d.payments || []).map(normalizePayment),
      notifications: (d.notifications || []).map(normalizeNotification),
      totalEarnings: Number(d.totalEarnings) || 0,
      monthlyEarnings: Number(d.monthlyEarnings) || 0,
      currentMonthLabel: d.currentMonthLabel || '',
      monthlySeries: d.monthlySeries || [],
    };
  });
}

export function ensureAdminDashboardSynced(force = false) {
  if (force) liveStore.lastFetched.adminDash = 0;
  scheduleFetch('adminDash', async () => {
    const res = await api.get('/admin/dashboard');
    const d = res.data || {};
    liveStore.adminDashboard = {
      stats: d.stats || {},
      customers: (d.customers || []).map((c) => normalizeUser(c)),
      drivers: (d.drivers || []).map(normalizeDriverProfile),
      bookings: (d.bookings || []).map(normalizeBooking),
      payments: (d.payments || []).map(normalizePayment),
      complaints: (d.complaints || []).map(normalizeComplaint),
      contactMessages: d.contactMessages || [],
      notifications: (d.notifications || []).map(normalizeNotification),
      monthlySeries: d.monthlySeries || [],
      statusCounts: d.statusCounts || [],
    };
  });
}

export function clearLiveStore() {
  liveStore.customerDashboard = null;
  liveStore.driverDashboard = null;
  liveStore.adminDashboard = null;
  liveStore.driverDetails = {};
  liveStore.lastFetched = {};
  liveStore.syncStatus = {};
}

if (typeof window !== 'undefined') {
  let lastFocusSync = 0;
  window.addEventListener('focus', () => {
    const now = Date.now();
    if (now - lastFocusSync < 4000) return;
    lastFocusSync = now;
    liveStore.lastFetched = {};
    emitSync();
  });
}
