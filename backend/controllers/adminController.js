const UserModel = require('../models/User');
const DriverModel = require('../models/DriverProfile');
const BookingModel = require('../models/Booking');
const PaymentModel = require('../models/Payment');
const ComplaintModel = require('../models/Complaint');
const NotificationModel = require('../models/Notification');
const ContactMessageModel = require('../models/ContactMessage');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { createNotification } = require('../utils/notificationHelper');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function buildAnalyticsData() {
  const [bookingsRes, paymentsRes, customersRes, drivers] = await Promise.all([
    BookingModel.findAll({ limit: 500 }),
    PaymentModel.findAll({ limit: 500 }),
    UserModel.findByRole('customer', { limit: 500 }),
    DriverModel.findAll(),
  ]);

  const bookings = bookingsRes.bookings;
  const paidPayments = paymentsRes.payments.filter((p) => p.paymentStatus === 'paid');
  const customers = customersRes.users;

  const statusCounts = ['pending', 'confirmed', 'started', 'completed', 'rejected', 'cancelled'].map(
    (st) => ({
      name: st.charAt(0).toUpperCase() + st.slice(1),
      value: bookings.filter((b) => b.bookingStatus === st).length,
    })
  );

  const now = new Date();
  const monthlySeries = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const yr = d.getFullYear();
    const mo = d.getMonth();
    const label = MONTH_NAMES[mo];

    const monthBookings = bookings.filter((b) => {
      const bd = new Date(b.createdAt);
      return bd.getFullYear() === yr && bd.getMonth() === mo;
    }).length;

    const monthRevenue = paidPayments
      .filter((p) => {
        const pd = new Date(p.paymentDate);
        return pd.getFullYear() === yr && pd.getMonth() === mo;
      })
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const monthCustomers = customers.filter((c) => {
      const cd = new Date(c.createdAt);
      return cd.getFullYear() === yr && cd.getMonth() === mo;
    }).length;

    const monthDrivers = drivers.filter((dr) => {
      const dd = new Date(dr.createdAt);
      return dd.getFullYear() === yr && dd.getMonth() === mo;
    }).length;

    monthlySeries.push({
      month: label,
      bookings: monthBookings,
      revenue: monthRevenue,
      customers: monthCustomers,
      drivers: monthDrivers,
    });
  }

  return { monthlySeries, statusCounts };
}

const getDashboard = asyncHandler(async (req, res) => {
  const [
    customersRes,
    driverProfiles,
    bookingsRes,
    paymentsRes,
    complaintsRes,
    contactMessages,
    notificationsRes,
    analytics,
  ] = await Promise.all([
    UserModel.findByRole('customer', { limit: 200 }),
    DriverModel.findAll(),
    BookingModel.findAll({ limit: 200 }),
    PaymentModel.findAll({ limit: 200 }),
    ComplaintModel.findAll({ limit: 200 }),
    ContactMessageModel.findAll(),
    NotificationModel.findByRecipient(req.user.id, { limit: 100 }),
    buildAnalyticsData(),
  ]);

  const customers = customersRes.users;
  const bookings = bookingsRes.bookings;
  const payments = paymentsRes.payments;
  const complaints = complaintsRes.complaints;

  const approvedDrivers = driverProfiles.filter((d) => d.verificationStatus === 'approved').length;
  const pendingVerifications = driverProfiles.filter((d) => d.verificationStatus === 'pending').length;
  const completedBookings = bookings.filter((b) => b.bookingStatus === 'completed').length;
  const cancelledBookings = bookings.filter((b) => b.bookingStatus === 'cancelled').length;
  const totalRevenue = payments
    .filter((p) => p.paymentStatus === 'paid')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  return ApiResponse.success(res, 200, 'Admin dashboard fetched', {
    stats: {
      totalCustomers: customers.length,
      totalDrivers: driverProfiles.length,
      approvedDrivers,
      pendingVerifications,
      totalBookings: bookings.length,
      completedBookings,
      cancelledBookings,
      totalRevenue,
    },
    customers,
    drivers: driverProfiles,
    bookings,
    payments,
    complaints,
    contactMessages,
    notifications: notificationsRes.notifications,
    monthlySeries: analytics.monthlySeries,
    statusCounts: analytics.statusCounts,
  });
});

const getPendingDrivers = asyncHandler(async (req, res) => {
  const drivers = await DriverModel.findAll({ verificationStatus: 'pending' });
  return ApiResponse.success(res, 200, 'Pending drivers fetched', { drivers });
});

const getAllDrivers = asyncHandler(async (req, res) => {
  const { verificationStatus } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const all = await DriverModel.findAll({
    verificationStatus: verificationStatus && verificationStatus !== 'all' ? verificationStatus.toLowerCase() : undefined,
  });
  const total = all.length;
  const drivers = all.slice((page - 1) * limit, page * limit);

  return ApiResponse.success(res, 200, 'Drivers fetched', {
    drivers,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const approveDriver = asyncHandler(async (req, res, next) => {
  const profile = await DriverModel.findByIdOrUserId(req.params.id, { preferProfileId: true });
  if (!profile) {
    return next(new AppError('Driver profile not found.', 404));
  }

  const updated = await DriverModel.updateById(profile.id, {
    verificationStatus: 'approved',
    rejectionReason: '',
    licenseDocument: { status: 'approved', rejectionReason: '' },
    identityDocument: { status: 'approved', rejectionReason: '' },
  });

  await createNotification({
    recipient: profile.userId,
    title: 'Verification Approved!',
    message: 'Congratulations! Your profile and documents are verified. You now appear in customer searches.',
    type: 'verification',
  });

  return ApiResponse.success(res, 200, 'Driver approved successfully', { driverProfile: updated });
});

const rejectDriver = asyncHandler(async (req, res, next) => {
  const profile = await DriverModel.findByIdOrUserId(req.params.id, { preferProfileId: true });
  if (!profile) {
    return next(new AppError('Driver profile not found.', 404));
  }

  const reason =
    (req.body.rejectionReason || '').trim() ||
    'Submitted documents could not be verified. Please re-upload clear copies.';

  const updated = await DriverModel.updateById(profile.id, {
    verificationStatus: 'rejected',
    rejectionReason: reason,
    licenseDocument: { status: 'rejected', rejectionReason: reason },
    identityDocument: { status: 'rejected', rejectionReason: reason },
  });

  await createNotification({
    recipient: profile.userId,
    title: 'Verification Rejected',
    message: `Admin rejected your verification: ${reason}`,
    type: 'verification',
  });

  return ApiResponse.success(res, 200, 'Driver verification rejected', { driverProfile: updated });
});

const getAllCustomers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const { users: customers, total } = await UserModel.findByRole('customer', {
    search,
    page,
    limit,
  });

  return ApiResponse.success(res, 200, 'Customers fetched', {
    customers,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const getUserDetails = asyncHandler(async (req, res, next) => {
  const user = await UserModel.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));

  let driverProfile = null;
  if (user.role === 'driver') {
    driverProfile = await DriverModel.findByUserId(user.id);
  }
  const bookingsCount = await BookingModel.countByUser(user.id);

  return ApiResponse.success(res, 200, 'User details fetched', {
    user,
    driverProfile,
    bookingsCount,
  });
});

const toggleUserStatus = asyncHandler(async (req, res, next) => {
  const user = await UserModel.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));
  if (user.role === 'admin') {
    return next(new AppError('Administrator accounts cannot be deactivated here.', 400));
  }

  const updated = await UserModel.updateById(user.id, { isActive: !user.isActive });

  return ApiResponse.success(
    res,
    200,
    `User account ${updated.isActive ? 'activated' : 'deactivated'} successfully`,
    { user: updated }
  );
});

const deleteUserAccount = asyncHandler(async (req, res, next) => {
  const user = await UserModel.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));
  if (user.role === 'admin') {
    return next(new AppError('Cannot delete administrator account.', 400));
  }

  await UserModel.deleteById(user.id);
  return ApiResponse.success(res, 200, 'User account deleted successfully');
});

const getAllBookings = asyncHandler(async (req, res) => {
  const { status, search = '' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const { bookings, total } = await BookingModel.findAll({
    status,
    search,
    page,
    limit,
  });

  return ApiResponse.success(res, 200, 'Bookings fetched', {
    bookings,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const getBookingDetails = asyncHandler(async (req, res, next) => {
  const booking = await BookingModel.findByIdOrCode(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));
  return ApiResponse.success(res, 200, 'Booking details fetched', { booking });
});

const updateBookingStatusAdmin = asyncHandler(async (req, res, next) => {
  const { status } = req.body;
  const normalized = String(status || '').toLowerCase();
  const valid = ['pending', 'confirmed', 'started', 'completed', 'rejected', 'cancelled'];
  if (!valid.includes(normalized)) {
    return next(new AppError('Invalid booking status.', 400));
  }

  const booking = await BookingModel.findById(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));

  const updated = await BookingModel.updateById(booking.id, { bookingStatus: normalized });
  return ApiResponse.success(res, 200, 'Booking status updated', { booking: updated });
});

const getAllPayments = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const { payments, total } = await PaymentModel.findAll({ page, limit });

  return ApiResponse.success(res, 200, 'Payments fetched', {
    payments,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const getAllComplaints = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const { complaints, total } = await ComplaintModel.findAll({ page, limit });

  return ApiResponse.success(res, 200, 'Complaints fetched', {
    complaints,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const updateComplaint = asyncHandler(async (req, res, next) => {
  const { status, adminResponse } = req.body;
  const complaint = await ComplaintModel.findById(req.params.id);
  if (!complaint) return next(new AppError('Complaint not found.', 404));

  const updates = {};
  if (status) {
    let normalized = String(status).trim().toLowerCase().replace(/[\s_]+/g, '-');
    if (normalized === 'in-review') normalized = 'in-progress';
    if (!['open', 'in-progress', 'resolved', 'closed'].includes(normalized)) {
      return next(new AppError('Invalid complaint status.', 400));
    }
    updates.status = normalized;
    if (normalized === 'resolved' || normalized === 'closed') {
      updates.resolvedAt = new Date();
    }
  }

  if (adminResponse !== undefined) {
    updates.adminResponse = adminResponse;
  }

  const updated = await ComplaintModel.updateById(complaint.id, updates);
  return ApiResponse.success(res, 200, 'Complaint updated', { complaint: updated });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const analytics = await buildAnalyticsData();
  return ApiResponse.success(res, 200, 'Analytics fetched', analytics);
});

module.exports = {
  getDashboard,
  getPendingDrivers,
  getAllDrivers,
  approveDriver,
  rejectDriver,
  getAllCustomers,
  getUserDetails,
  toggleUserStatus,
  deleteUserAccount,
  getAllBookings,
  getBookingDetails,
  updateBookingStatusAdmin,
  getAllPayments,
  getAllComplaints,
  updateComplaint,
  getAnalytics,
};
