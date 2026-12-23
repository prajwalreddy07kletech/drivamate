import api, { USE_MOCK_API } from './api';
import { getDb, pushNotification, resetDb, updateDb } from './storageService';
import { analyticsMonthlySeries } from '../data/mockData';
import {
  ensureAdminDashboardSynced,
  ensureApprovedDriversSynced,
  getSyncStatus,
  liveStore,
} from './backendSync';

export function getAdminSyncStatus() {
  if (USE_MOCK_API) return { loading: false, error: '', hasLoaded: true };
  return getSyncStatus('adminDash');
}

export function retryAdminSync() {
  if (!USE_MOCK_API) ensureAdminDashboardSynced(true);
}

export function getAdminDashboardData() {
  if (!USE_MOCK_API) {
    ensureAdminDashboardSynced();
    return (
      liveStore.adminDashboard || {
        stats: {
          totalCustomers: 0,
          totalDrivers: 0,
          approvedDrivers: 0,
          pendingVerifications: 0,
          totalBookings: 0,
          completedBookings: 0,
          cancelledBookings: 0,
          totalRevenue: 0,
        },
        customers: [],
        drivers: [],
        bookings: [],
        payments: [],
        complaints: [],
        contactMessages: [],
        notifications: [],
        monthlySeries: analyticsMonthlySeries,
        statusCounts: [],
      }
    );
  }

  const db = getDb();

  const totalCustomers = db.customers.length;
  const totalDrivers = db.drivers.length;
  const approvedDrivers = db.drivers.filter((d) => d.verificationStatus === 'Approved').length;
  const pendingVerifications = db.drivers.filter((d) => d.verificationStatus === 'Pending Verification').length;
  const totalBookings = db.bookings.length;
  const completedBookings = db.bookings.filter((b) => b.status === 'Completed').length;
  const cancelledBookings = db.bookings.filter((b) => b.status === 'Cancelled').length;
  const totalRevenue = db.payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const statusCounts = ['Pending', 'Confirmed', 'Started', 'Completed', 'Rejected', 'Cancelled'].map(
    (status) => ({
      name: status,
      value: db.bookings.filter((b) => b.status === status).length,
    })
  );

  const notifications = db.notifications
    .filter((n) => n.role === 'admin')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return {
    stats: {
      totalCustomers,
      totalDrivers,
      approvedDrivers,
      pendingVerifications,
      totalBookings,
      completedBookings,
      cancelledBookings,
      totalRevenue,
    },
    customers: db.customers,
    drivers: db.drivers,
    bookings: [...db.bookings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    payments: [...db.payments].sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate)),
    complaints: [...db.complaints].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    contactMessages: db.contactMessages || [],
    notifications,
    monthlySeries: analyticsMonthlySeries,
    statusCounts,
  };
}

export async function toggleCustomerStatus(customerId) {
  if (!USE_MOCK_API) {
    await api.patch(`/admin/users/${customerId}/toggle-status`);
    ensureAdminDashboardSynced(true);
    return;
  }
  updateDb((draft) => {
    draft.customers = draft.customers.map((c) =>
      c.id === customerId ? { ...c, status: c.status === 'Active' ? 'Blocked' : 'Active' } : c
    );
    return draft;
  });
}

export async function removeCustomer(customerId) {
  if (!USE_MOCK_API) {
    await api.delete(`/admin/users/${customerId}`);
    ensureAdminDashboardSynced(true);
    return;
  }
  updateDb((draft) => {
    draft.customers = draft.customers.filter((c) => c.id !== customerId);
    return draft;
  });
}

export async function toggleDriverAccountStatus(driverId) {
  if (!USE_MOCK_API) {
    await api.patch(`/admin/users/${driverId}/toggle-status`);
    ensureAdminDashboardSynced(true);
    ensureApprovedDriversSynced(true);
    return;
  }
  updateDb((draft) => {
    draft.drivers = draft.drivers.map((d) =>
      d.id === driverId
        ? { ...d, accountStatus: d.accountStatus === 'Active' ? 'Blocked' : 'Active' }
        : d
    );
    return draft;
  });
}

export async function removeDriver(driverId) {
  if (!USE_MOCK_API) {
    await api.delete(`/admin/users/${driverId}`);
    ensureAdminDashboardSynced(true);
    ensureApprovedDriversSynced(true);
    return;
  }
  updateDb((draft) => {
    draft.drivers = draft.drivers.filter((d) => d.id !== driverId);
    return draft;
  });
}

export async function verifyDriver({ driverId, decision, rejectionReason = '' }) {
  if (!USE_MOCK_API) {
    const matched = liveStore.adminDashboard?.drivers?.find(
      (d) => d.id === driverId || d.driverProfileId === driverId
    );
    const targetId = matched?.driverProfileId || driverId;
    if (decision === 'Approved') {
      await api.patch(`/admin/drivers/${targetId}/approve`);
    } else {
      await api.patch(`/admin/drivers/${targetId}/reject`, { rejectionReason });
    }
    ensureAdminDashboardSynced(true);
    ensureApprovedDriversSynced(true);
    return;
  }

  updateDb((draft) => {
    draft.drivers = draft.drivers.map((d) => {
      if (d.id !== driverId) return d;
      if (decision === 'Approved') {
        const nextDocs = {
          licence: { ...d.documents?.licence, status: 'Approved', rejectionReason: '' },
          identity: { ...d.documents?.identity, status: 'Approved', rejectionReason: '' },
        };
        pushNotification(draft, {
          userId: d.id,
          role: 'driver',
          title: 'Verification Approved!',
          message: 'Congratulations! Your profile and documents are verified. You now appear in customer searches.',
          type: 'verification',
        });
        return {
          ...d,
          verificationStatus: 'Approved',
          rejectionReason: '',
          documents: nextDocs,
        };
      }

      const reason =
        rejectionReason.trim() || 'Submitted documents could not be verified. Please re-upload clear copies.';
      const nextDocs = {
        licence: { ...d.documents?.licence, status: 'Rejected', rejectionReason: reason },
        identity: { ...d.documents?.identity, status: 'Rejected', rejectionReason: reason },
      };
      pushNotification(draft, {
        userId: d.id,
        role: 'driver',
        title: 'Verification Rejected',
        message: `Admin rejected your verification: ${reason}`,
        type: 'verification',
      });
      return {
        ...d,
        verificationStatus: 'Rejected',
        rejectionReason: reason,
        documents: nextDocs,
      };
    });
    return draft;
  });
}

export async function updateBookingStatusAdmin(bookingId, status) {
  if (!USE_MOCK_API) {
    const match = liveStore.adminDashboard?.bookings?.find(
      (b) => b.id === bookingId || b._id === bookingId
    );
    const mongoId = match?._id || bookingId;
    await api.patch(`/admin/bookings/${mongoId}/status`, { status });
    ensureAdminDashboardSynced(true);
    return;
  }
  updateDb((draft) => {
    draft.bookings = draft.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b));
    return draft;
  });
}

export async function updateComplaint({ complaintId, status, adminNotes }) {
  if (!USE_MOCK_API) {
    const match = liveStore.adminDashboard?.complaints?.find(
      (c) => c.id === complaintId || c._id === complaintId
    );
    const mongoId = match?._id || complaintId;
    await api.patch(`/admin/complaints/${mongoId}`, {
      status,
      adminResponse: adminNotes,
    });
    ensureAdminDashboardSynced(true);
    return;
  }
  updateDb((draft) => {
    draft.complaints = draft.complaints.map((c) => {
      if (c.id !== complaintId) return c;
      return {
        ...c,
        status: status ?? c.status,
        adminNotes: adminNotes !== undefined ? adminNotes : c.adminNotes,
        resolvedAt: status === 'Resolved' ? new Date().toISOString() : c.resolvedAt,
      };
    });
    return draft;
  });
}

export async function submitContactMessage(payload) {
  if (!USE_MOCK_API) {
    const res = await api.post('/auth/contact', payload);
    return res.data?.contact;
  }
  const msg = {
    id: `MSG-${Date.now()}`,
    ...payload,
    createdAt: new Date().toISOString(),
  };
  updateDb((draft) => {
    draft.contactMessages = [msg, ...(draft.contactMessages || [])];
    pushNotification(draft, {
      userId: 'admin-1',
      role: 'admin',
      title: 'New Contact Inquiry',
      message: `${payload.name} (${payload.email}) sent a message: "${payload.subject}"`,
      type: 'system',
    });
    return draft;
  });
  return msg;
}

export function resetAllDemoData() {
  return resetDb();
}
