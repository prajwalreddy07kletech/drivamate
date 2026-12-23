const path = require('path');
const fs = require('fs');
const UserModel = require('../models/User');
const DriverModel = require('../models/DriverProfile');
const BookingModel = require('../models/Booking');
const ReviewModel = require('../models/Review');
const PaymentModel = require('../models/Payment');
const NotificationModel = require('../models/Notification');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { getTimeSlotFromTime } = require('../utils/fareCalculator');
const { createNotification } = require('../utils/notificationHelper');

// Public & Customer Driver Discovery (Strictly Approved & Active Drivers Only)
const getApprovedDrivers = asyncHandler(async (req, res) => {
  const {
    city = '',
    location = '',
    date = '',
    time = '',
    minExperience = 0,
    minRating = 0,
    maxRate = 100000,
    availability = 'all',
    sortBy = 'highest_rated',
  } = req.query;

  const searchCity = (city || location).trim().toLowerCase();
  const requestedSlot = time ? getTimeSlotFromTime(time) : '';

  const profiles = await DriverModel.findAll({
    verificationStatus: 'approved',
    onlyActiveUsers: true,
    minExperience,
    minRating,
    maxRate,
  });

  let activeConflictingDriverIds = new Set();
  if (date && time) {
    activeConflictingDriverIds = await BookingModel.findActiveSlotsForDate(date, requestedSlot);
  }

  const filtered = profiles.filter((p) => {
    if (availability && availability.toLowerCase() !== 'all') {
      const normalizedAvail = availability.toLowerCase().replace(' ', '_');
      if (p.availability?.status !== normalizedAvail) return false;
    }

    if (date && p.availability?.blockedDates?.includes(date)) {
      return false;
    }

    if (requestedSlot && p.availability?.timeSlots?.length) {
      const hasSlot =
        p.availability.timeSlots.includes(requestedSlot) ||
        p.availability.timeSlots.includes('Full Day (24 Hrs)');
      if (!hasSlot) return false;
    }

    if (activeConflictingDriverIds.has(String(p.userId))) {
      return false;
    }

    if (searchCity) {
      const haystack = `${p.city} ${p.user?.name || ''} ${(p.serviceAreas || []).join(' ')} ${(p.specialties || []).join(' ')}`.toLowerCase();
      if (!haystack.includes(searchCity)) return false;
    }

    return true;
  });

  if (sortBy === 'lowest_price') {
    filtered.sort((a, b) => a.dailyRate - b.dailyRate);
  } else if (sortBy === 'most_experienced') {
    filtered.sort((a, b) => b.experience - a.experience);
  } else {
    filtered.sort((a, b) => b.averageRating - a.averageRating || b.totalTrips - a.totalTrips);
  }

  return ApiResponse.success(res, 200, 'Approved drivers fetched', { drivers: filtered });
});

const getDriverById = asyncHandler(async (req, res, next) => {
  const profile = await DriverModel.findByIdOrUserId(req.params.id);

  if (!profile || !profile.user?.isActive || profile.verificationStatus !== 'approved') {
    return next(new AppError('Verified driver profile not found.', 404));
  }

  const reviews = await ReviewModel.findByDriver(profile.userId);

  return ApiResponse.success(res, 200, 'Driver profile fetched', {
    driver: profile,
    reviews,
  });
});

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildDriverEarningsSummary(payments = []) {
  const paidPayments = payments.filter((p) => p.paymentStatus === 'paid');
  const totalEarnings = paidPayments.reduce((sum, p) => sum + Number(p.amount), 0);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentMonthLabel = MONTH_NAMES[currentMonth];

  const monthlyEarnings = paidPayments
    .filter((p) => {
      const pd = new Date(p.paymentDate || p.createdAt);
      return pd.getFullYear() === currentYear && pd.getMonth() === currentMonth;
    })
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const monthlySeries = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - i, 1);
    const yr = d.getFullYear();
    const mo = d.getMonth();
    const amount = paidPayments
      .filter((p) => {
        const pd = new Date(p.paymentDate || p.createdAt);
        return pd.getFullYear() === yr && pd.getMonth() === mo;
      })
      .reduce((sum, p) => sum + Number(p.amount), 0);
    monthlySeries.push({
      month: MONTH_NAMES[mo],
      earnings: amount,
      amount,
    });
  }

  return { totalEarnings, monthlyEarnings, currentMonthLabel, monthlySeries };
}

// Driver Portal Endpoints
const getDriverDashboard = asyncHandler(async (req, res, next) => {
  const driverId = req.user.id;
  const profile = await DriverModel.findByUserId(driverId);
  if (!profile) {
    return next(new AppError('Driver profile not found.', 404));
  }

  const [bookingsRes, reviews, paymentsRes, notificationsRes] = await Promise.all([
    BookingModel.findAll({ driverId }),
    ReviewModel.findByDriver(driverId),
    PaymentModel.findAll({ driverId }),
    NotificationModel.findByRecipient(driverId),
  ]);

  const { totalEarnings, monthlyEarnings, currentMonthLabel, monthlySeries } =
    buildDriverEarningsSummary(paymentsRes.payments);

  return ApiResponse.success(res, 200, 'Driver dashboard fetched', {
    driverProfile: profile,
    bookings: bookingsRes.bookings,
    reviews,
    payments: paymentsRes.payments,
    notifications: notificationsRes.notifications,
    totalEarnings,
    monthlyEarnings,
    currentMonthLabel,
    monthlySeries,
  });
});

const updateDriverProfile = asyncHandler(async (req, res, next) => {
  const profile = await DriverModel.findByUserId(req.user.id);
  if (!profile) {
    return next(new AppError('Driver profile not found.', 404));
  }

  const userUpdates = {};
  ['name', 'phone', 'city', 'profileImage', 'preferences'].forEach((f) => {
    if (req.body[f] !== undefined) userUpdates[f] = req.body[f];
  });
  await UserModel.updateById(req.user.id, userUpdates);

  const profileUpdates = {};
  [
    'experience',
    'licenseNumber',
    'city',
    'serviceAreas',
    'languages',
    'transmissionTypes',
    'specialties',
    'description',
    'hourlyRate',
    'dailyRate',
    'tripBaseRate',
  ].forEach((f) => {
    if (req.body[f] !== undefined) profileUpdates[f] = req.body[f];
  });
  if (req.body.availabilityStatus !== undefined) {
    const raw = String(req.body.availabilityStatus).toLowerCase().replace(' ', '_');
    if (['available', 'busy', 'on_leave'].includes(raw)) {
      profileUpdates.availabilityStatus = raw;
    }
  }
  if (req.body.licenceNumber !== undefined) profileUpdates.licenseNumber = req.body.licenceNumber;
  if (req.body.bio !== undefined) profileUpdates.description = req.body.bio;
  if (req.body.ratePerDay !== undefined) profileUpdates.dailyRate = Number(req.body.ratePerDay);
  if (req.body.ratePerTrip !== undefined) profileUpdates.tripBaseRate = Number(req.body.ratePerTrip);

  const updated = await DriverModel.updateById(profile.id, profileUpdates);
  return ApiResponse.success(res, 200, 'Driver profile updated', { driverProfile: updated });
});

const getAvailability = asyncHandler(async (req, res, next) => {
  const profile = await DriverModel.findByUserId(req.user.id);
  if (!profile) return next(new AppError('Driver profile not found.', 404));
  return ApiResponse.success(res, 200, 'Availability fetched', { availability: profile.availability });
});

const updateAvailability = asyncHandler(async (req, res, next) => {
  const profile = await DriverModel.findByUserId(req.user.id);
  if (!profile) return next(new AppError('Driver profile not found.', 404));

  const { status, availabilityStatus, blockedDates, timeSlots } = req.body;
  const updates = {};

  if (status || availabilityStatus) {
    const raw = (status || availabilityStatus).toLowerCase().replace(' ', '_');
    if (!['available', 'busy', 'on_leave'].includes(raw)) {
      return next(new AppError('Invalid availability status.', 400));
    }
    updates.availabilityStatus = raw;
  }
  if (Array.isArray(blockedDates)) {
    updates.blockedDates = blockedDates;
  }
  if (Array.isArray(timeSlots)) {
    if (timeSlots.length === 0) {
      return next(new AppError('At least one time slot must remain active.', 400));
    }
    updates.timeSlots = timeSlots;
  }

  const updated = await DriverModel.updateById(profile.id, updates);
  return ApiResponse.success(res, 200, 'Availability updated', { availability: updated.availability });
});

const uploadVerificationDocument = asyncHandler(async (req, res, next) => {
  const docType = req.body.docType === 'identity' ? 'identity' : 'licence';
  const profile = await DriverModel.findByUserId(req.user.id);
  if (!profile) return next(new AppError('Driver profile not found.', 404));

  if (!req.file) {
    return next(new AppError('Please attach a valid JPEG, PNG, WEBP, or PDF document file.', 400));
  }

  let fileData = null;
  try {
    fileData = fs.readFileSync(req.file.path);
  } catch {
    fileData = null;
  }

  const docData = {
    status: 'submitted',
    fileName: req.file.originalname,
    filePath: req.file.filename,
    mimeType: req.file.mimetype,
    fileData,
    uploadedAt: new Date(),
    rejectionReason: '',
  };

  const updates =
    docType === 'identity' ? { identityDocument: docData } : { licenseDocument: docData };

  if (profile.verificationStatus === 'rejected') {
    updates.verificationStatus = 'pending';
    updates.rejectionReason = '';
  }

  const updated = await DriverModel.updateById(profile.id, updates);

  const admins = await UserModel.findActiveAdmins();
  await Promise.all(
    admins.map((admin) =>
      createNotification({
        recipient: admin.id,
        title: 'Driver Document Uploaded',
        message: `${req.user.name} uploaded ${docType === 'identity' ? 'Identity Proof' : 'Driving Licence'} for verification.`,
        type: 'verification',
      })
    )
  );

  return ApiResponse.success(res, 200, 'Document uploaded successfully and submitted for review', {
    driverProfile: updated,
  });
});

const getDocuments = asyncHandler(async (req, res, next) => {
  const profile = await DriverModel.findByUserId(req.user.id);
  if (!profile) return next(new AppError('Driver profile not found.', 404));
  return ApiResponse.success(res, 200, 'Document status fetched', {
    documents: {
      licenseDocument: profile.licenseDocument,
      identityDocument: profile.identityDocument,
      verificationStatus: profile.verificationStatus,
      rejectionReason: profile.rejectionReason,
      licenseNumber: profile.licenseNumber,
    },
  });
});

const viewProtectedDocumentFile = asyncHandler(async (req, res, next) => {
  const { driverProfileId, docType } = req.params;
  const profile = await DriverModel.findByIdOrUserId(driverProfileId, { preferProfileId: true });
  if (!profile) return next(new AppError('Driver profile not found.', 404));

  const isOwner = Number(profile.userId) === Number(req.user.id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return next(new AppError('Not authorized to access verification documents.', 403));
  }

  const doc = docType === 'identity' ? profile.identityDocument : profile.licenseDocument;
  if (!doc || (!doc.filePath && !doc.hasFile)) {
    return next(new AppError('Document file has not been uploaded yet.', 404));
  }

  if (doc.filePath) {
    const fullPath = path.join(__dirname, '..', 'uploads', 'documents', path.basename(doc.filePath));
    if (fs.existsSync(fullPath)) {
      if (doc.mimeType) res.setHeader('Content-Type', doc.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.fileName || 'document')}"`);
      return res.sendFile(fullPath);
    }
  }

  // Fallback to MySQL LONGBLOB storage (ensures uploads survive Railway redeploys/restarts)
  const stored = await DriverModel.findDocumentBlob(profile.id, docType);
  if (stored?.fileData) {
    res.setHeader('Content-Type', stored.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(stored.fileName || 'document')}"`
    );
    res.setHeader('Cache-Control', 'private, no-store');
    return res.send(stored.fileData);
  }

  return next(
    new AppError(
      'Uploaded file is unavailable because this server restarted before database file persistence was enabled. Please ask the driver to re-upload the document.',
      404
    )
  );
});

const getDriverBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const { bookings, total } = await BookingModel.findAll({
    driverId: req.user.id,
    status,
    page,
    limit,
  });

  return ApiResponse.success(res, 200, 'Driver bookings fetched', {
    bookings,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const acceptBooking = asyncHandler(async (req, res, next) => {
  const booking = await BookingModel.findById(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));

  if (Number(booking.driver.id || booking.driver) !== Number(req.user.id)) {
    return next(new AppError('Not authorized to modify this booking.', 403));
  }
  if (booking.bookingStatus !== 'pending') {
    return next(new AppError(`Cannot accept booking in '${booking.bookingStatus}' state.`, 400));
  }

  const conflicts = await BookingModel.findConflictingBookings({
    driverId: req.user.id,
    travelDate: booking.travelDate,
    timeSlot: booking.timeSlot,
    excludeBookingId: booking.id,
  });
  if (conflicts.length > 0) {
    return next(
      new AppError(
        `You already have a confirmed booking (${conflicts[0].booking_code}) on ${booking.travelDate} during ${booking.timeSlot}.`,
        409
      )
    );
  }

  const updated = await BookingModel.updateById(booking.id, {
    bookingStatus: 'confirmed',
    rejectionReason: '',
  });

  await createNotification({
    recipient: booking.customer.id || booking.customer,
    title: 'Booking Confirmed',
    message: `${req.user.name} accepted your booking ${booking.bookingCode} for ${booking.travelDate}.`,
    type: 'booking',
  });

  return ApiResponse.success(res, 200, 'Booking accepted', { booking: updated });
});

const rejectBooking = asyncHandler(async (req, res, next) => {
  const booking = await BookingModel.findById(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));

  if (Number(booking.driver.id || booking.driver) !== Number(req.user.id)) {
    return next(new AppError('Not authorized to modify this booking.', 403));
  }
  if (booking.bookingStatus !== 'pending') {
    return next(new AppError(`Cannot reject booking in '${booking.bookingStatus}' state.`, 400));
  }

  const reason = (req.body.rejectionReason || '').trim() || 'Driver unavailable for this slot.';
  const updates = {
    bookingStatus: 'rejected',
    rejectionReason: reason,
  };

  if (booking.paymentStatus === 'paid') {
    updates.paymentStatus = 'refunded';
    await PaymentModel.updateByBooking(booking.id, { paymentStatus: 'refunded' });
  }

  const updated = await BookingModel.updateById(booking.id, updates);

  await createNotification({
    recipient: booking.customer.id || booking.customer,
    title: 'Booking Rejected',
    message: `${req.user.name} declined booking ${booking.bookingCode}. Reason: ${reason}`,
    type: 'booking',
  });

  return ApiResponse.success(res, 200, 'Booking rejected', { booking: updated });
});

const startTrip = asyncHandler(async (req, res, next) => {
  const booking = await BookingModel.findById(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));

  if (Number(booking.driver.id || booking.driver) !== Number(req.user.id)) {
    return next(new AppError('Not authorized to update this trip.', 403));
  }
  if (booking.bookingStatus !== 'confirmed') {
    return next(new AppError('Only confirmed bookings can be started.', 400));
  }

  const updated = await BookingModel.updateById(booking.id, { bookingStatus: 'started' });

  await createNotification({
    recipient: booking.customer.id || booking.customer,
    title: 'Trip Started',
    message: `${req.user.name} has started your trip ${booking.bookingCode}. Have a comfortable journey!`,
    type: 'booking',
  });

  return ApiResponse.success(res, 200, 'Trip started', { booking: updated });
});

const completeTrip = asyncHandler(async (req, res, next) => {
  const booking = await BookingModel.findById(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));

  if (Number(booking.driver.id || booking.driver) !== Number(req.user.id)) {
    return next(new AppError('Not authorized to complete this trip.', 403));
  }
  if (!['confirmed', 'started'].includes(booking.bookingStatus)) {
    return next(new AppError(`Cannot complete a booking in '${booking.bookingStatus}' state.`, 400));
  }

  const updates = { bookingStatus: 'completed' };
  if (booking.paymentStatus === 'pending') {
    updates.paymentStatus = 'paid';
    await PaymentModel.updateByBooking(booking.id, {
      paymentStatus: 'paid',
      paymentMethod: 'UPI',
      paymentDate: new Date(),
    });
  }

  const updated = await BookingModel.updateById(booking.id, updates);
  await DriverModel.incrementTotalTrips(booking.driverProfile);

  await createNotification({
    recipient: booking.customer.id || booking.customer,
    title: 'Trip Completed!',
    message: `Trip ${booking.bookingCode} with ${req.user.name} is complete. Please rate your experience in Reviews.`,
    type: 'booking',
  });

  return ApiResponse.success(res, 200, 'Trip marked as completed', { booking: updated });
});

const getEarnings = asyncHandler(async (req, res) => {
  const { payments } = await PaymentModel.findAll({ driverId: req.user.id });
  const paidPayments = payments.filter((p) => p.paymentStatus === 'paid');
  const { totalEarnings, monthlyEarnings, currentMonthLabel, monthlySeries } =
    buildDriverEarningsSummary(payments);

  return ApiResponse.success(res, 200, 'Driver earnings fetched', {
    totalEarnings,
    monthlyEarnings,
    currentMonthLabel,
    monthlySeries,
    completedPaidTrips: paidPayments.length,
    payments,
  });
});

module.exports = {
  getApprovedDrivers,
  getDriverById,
  getDriverDashboard,
  updateDriverProfile,
  getAvailability,
  updateAvailability,
  uploadVerificationDocument,
  getDocuments,
  viewProtectedDocumentFile,
  getDriverBookings,
  acceptBooking,
  rejectBooking,
  startTrip,
  completeTrip,
  getEarnings,
};
