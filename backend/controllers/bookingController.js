const BookingModel = require('../models/Booking');
const DriverModel = require('../models/DriverProfile');
const VehicleModel = require('../models/Vehicle');
const PaymentModel = require('../models/Payment');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const {
  calculateFare,
  getTimeSlotFromTime,
  normalizeTripType,
} = require('../utils/fareCalculator');
const { createNotification } = require('../utils/notificationHelper');

const calculateFarePreview = asyncHandler(async (req, res, next) => {
  const { driverId, tripType = 'outstation', estimatedDuration = 1 } = req.body;
  const profile = await DriverModel.findByIdOrUserId(driverId);
  if (!profile) {
    return next(new AppError('Driver not found.', 404));
  }

  const fareResult = calculateFare({
    dailyRate: profile.dailyRate,
    tripBaseRate: profile.tripBaseRate,
    tripType,
    estimatedDuration,
  });

  return ApiResponse.success(res, 200, 'Fare calculated', fareResult);
});

function parseCoords(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const lat = Number(raw.lat);
  const lng = Number(raw.lng ?? raw.lon);
  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

function haversineDistanceKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.max(5, Math.round(straightKm * 1.25));
}

const createBooking = asyncHandler(async (req, res, next) => {
  const {
    driverId,
    vehicleId,
    pickupLocation,
    destination,
    pickupCoords,
    destinationCoords,
    travelDate,
    pickupDate,
    pickupTime,
    tripType = 'outstation',
    estimatedDuration = 1,
    durationDays,
    distance = 50,
    specialInstructions = '',
    additionalInstructions,
  } = req.body;

  const dateStr = travelDate || pickupDate;
  const duration = Number(estimatedDuration || durationDays) || 1;
  const instructions = specialInstructions || additionalInstructions || '';

  // 1. Validate driver & approval status
  const profile = await DriverModel.findByIdOrUserId(driverId);
  if (!profile || !profile.user?.isActive) {
    return next(new AppError('Selected driver was not found or is inactive.', 404));
  }
  if (profile.verificationStatus !== 'approved') {
    return next(new AppError('Cannot book an unapproved driver.', 400));
  }

  // 2. Validate driver availability for requested date & time slot
  if (profile.availability?.status === 'on_leave') {
    return next(new AppError('Selected driver is currently on leave.', 400));
  }
  if (profile.availability?.blockedDates?.includes(dateStr)) {
    return next(new AppError('Selected driver is unavailable on this travel date.', 409));
  }

  const timeSlot = getTimeSlotFromTime(pickupTime);
  if (profile.availability?.timeSlots?.length) {
    const hasSlot =
      profile.availability.timeSlots.includes(timeSlot) ||
      profile.availability.timeSlots.includes('Full Day (24 Hrs)');
    if (!hasSlot) {
      return next(new AppError(`Driver does not operate during ${timeSlot}.`, 409));
    }
  }

  const conflicts = await BookingModel.findConflictingBookings({
    driverId: profile.userId,
    travelDate: dateStr,
    timeSlot,
  });
  if (conflicts.length > 0) {
    return next(
      new AppError('Selected driver already has a confirmed trip during this time slot.', 409)
    );
  }

  // 3. Validate customer's personal vehicle ownership
  const vehicle = await VehicleModel.findById(vehicleId);
  if (!vehicle) {
    return next(new AppError('Selected vehicle was not found.', 404));
  }
  if (Number(vehicle.ownerId) !== Number(req.user.id)) {
    return next(new AppError('You can only book a driver for your own registered vehicle.', 403));
  }

  // 4. Centralized transparent fare calculation
  const fareResult = calculateFare({
    dailyRate: profile.dailyRate,
    tripBaseRate: profile.tripBaseRate,
    tripType,
    estimatedDuration: duration,
  });

  const bookingCode = `BK-${Math.floor(1020 + Math.random() * 8900)}-${Date.now().toString().slice(-3)}`;

  const parsedPickupCoords = parseCoords(pickupCoords);
  const parsedDestinationCoords = parseCoords(destinationCoords);
  const computedDistance =
    parsedPickupCoords && parsedDestinationCoords
      ? haversineDistanceKm(parsedPickupCoords, parsedDestinationCoords)
      : Number(distance) || 50;

  const fareBreakdownWithCoords = {
    ...fareResult.breakdown,
    coordinates:
      parsedPickupCoords || parsedDestinationCoords
        ? {
            pickup: parsedPickupCoords,
            destination: parsedDestinationCoords,
          }
        : undefined,
  };

  const booking = await BookingModel.create({
    bookingCode,
    customerId: req.user.id,
    driverId: profile.userId,
    driverProfileId: profile.id,
    vehicleId: vehicle.id,
    pickupLocation: pickupLocation.trim(),
    destination: destination.trim(),
    travelDate: dateStr,
    pickupTime,
    timeSlot,
    tripType: normalizeTripType(tripType),
    estimatedDuration: duration,
    distance: computedDistance,
    specialInstructions: instructions.trim(),
    fare: fareResult.totalFare,
    fareBreakdown: fareBreakdownWithCoords,
    bookingStatus: 'pending',
    paymentStatus: 'pending',
  });

  await PaymentModel.create({
    bookingId: booking.id,
    customerId: req.user.id,
    driverId: profile.userId,
    amount: fareResult.totalFare,
    paymentMethod: 'Pending',
    transactionId: `PAY-${Math.floor(5100 + Math.random() * 4800)}-${Date.now().toString().slice(-4)}`,
    paymentStatus: 'pending',
  });

  await Promise.all([
    createNotification({
      recipient: profile.userId,
      title: 'New Booking Request',
      message: `${req.user.name} requested a ${booking.tripType} trip (${booking.bookingCode}) for ${vehicle.brand} ${vehicle.model} (${vehicle.registrationNumber}) on ${dateStr}.`,
      type: 'booking',
    }),
    createNotification({
      recipient: req.user.id,
      title: 'Booking Submitted (Pending)',
      message: `Your request ${booking.bookingCode} with ${profile.user.name} is pending driver confirmation.`,
      type: 'booking',
    }),
  ]);

  return ApiResponse.success(res, 201, 'Booking created successfully', {
    booking,
    fareBreakdown: fareResult.breakdown,
  });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const { bookings, total } = await BookingModel.findAll({
    customerId: req.user.id,
    status,
    page,
    limit,
  });

  return ApiResponse.success(res, 200, 'Customer bookings fetched', {
    bookings,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const getBookingById = asyncHandler(async (req, res, next) => {
  const booking = await BookingModel.findByIdOrCode(req.params.id);

  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  const userId = Number(req.user.id);
  const isAllowed =
    req.user.role === 'admin' ||
    Number(booking.customer.id || booking.customer) === userId ||
    Number(booking.driver.id || booking.driver) === userId;

  if (!isAllowed) {
    return next(new AppError('You are not authorized to view this booking.', 403));
  }

  return ApiResponse.success(res, 200, 'Booking details fetched', { booking });
});

const cancelBooking = asyncHandler(async (req, res, next) => {
  const booking = await BookingModel.findById(req.params.id);
  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  if (Number(booking.customer.id || booking.customer) !== Number(req.user.id)) {
    return next(new AppError('You are not authorized to cancel this booking.', 403));
  }

  if (!['pending', 'confirmed'].includes(booking.bookingStatus)) {
    return next(
      new AppError(`Cannot cancel booking in '${booking.bookingStatus}' state.`, 400)
    );
  }

  const updates = { bookingStatus: 'cancelled' };
  if (booking.paymentStatus === 'paid') {
    updates.paymentStatus = 'refunded';
    await PaymentModel.updateByBooking(booking.id, { paymentStatus: 'refunded' });
  }
  const updated = await BookingModel.updateById(booking.id, updates);

  await Promise.all([
    createNotification({
      recipient: booking.driver.id || booking.driver,
      title: 'Booking Cancelled by Customer',
      message: `${req.user.name} cancelled booking ${booking.bookingCode} scheduled for ${booking.travelDate}.`,
      type: 'booking',
    }),
    createNotification({
      recipient: req.user.id,
      title: 'Booking Cancelled',
      message: `Booking ${booking.bookingCode} has been cancelled.`,
      type: 'booking',
    }),
  ]);

  return ApiResponse.success(res, 200, 'Booking cancelled successfully', { booking: updated });
});

module.exports = {
  calculateFarePreview,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
};
