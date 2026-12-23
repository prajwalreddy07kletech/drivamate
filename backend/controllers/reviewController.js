const BookingModel = require('../models/Booking');
const ReviewModel = require('../models/Review');
const DriverModel = require('../models/DriverProfile');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { createNotification } = require('../utils/notificationHelper');

const submitReview = asyncHandler(async (req, res, next) => {
  const { bookingId, rating, comment = '' } = req.body;

  const booking = await BookingModel.findByIdOrCode(bookingId);
  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  if (Number(booking.customer.id || booking.customer) !== Number(req.user.id)) {
    return next(new AppError('You can only review your own bookings.', 403));
  }

  if (booking.bookingStatus !== 'completed') {
    return next(new AppError('Reviews can only be submitted after trip completion.', 400));
  }

  if (booking.isReviewed) {
    return next(new AppError('A review has already been submitted for this booking.', 409));
  }

  const existing = await ReviewModel.findByBooking(booking.id);
  if (existing) {
    return next(new AppError('A review already exists for this booking.', 409));
  }

  const driverUserId = booking.driver.id || booking.driver;

  const review = await ReviewModel.create({
    customerId: req.user.id,
    driverId: driverUserId,
    bookingId: booking.id,
    rating: Number(rating),
    comment,
  });

  await BookingModel.updateById(booking.id, { isReviewed: true });
  await ReviewModel.recalculateDriverRating(driverUserId);

  await createNotification({
    recipient: driverUserId,
    title: `New ${rating}-Star Customer Review`,
    message: `${req.user.name} rated your trip ${booking.bookingCode} ${rating}/5 stars.`,
    type: 'review',
  });

  return ApiResponse.success(res, 201, 'Review submitted successfully', { review });
});

const getDriverReviews = asyncHandler(async (req, res) => {
  const profile = await DriverModel.findByIdOrUserId(req.params.driverId);
  const targetUserId = profile ? profile.userId : req.params.driverId;
  const reviews = await ReviewModel.findByDriver(targetUserId);

  return ApiResponse.success(res, 200, 'Driver reviews fetched', { reviews });
});

const getMyReviews = asyncHandler(async (req, res) => {
  const reviews =
    req.user.role === 'driver'
      ? await ReviewModel.findByDriver(req.user.id)
      : await ReviewModel.findByCustomer(req.user.id);

  return ApiResponse.success(res, 200, 'Reviews fetched', { reviews });
});

module.exports = {
  submitReview,
  getDriverReviews,
  getMyReviews,
};
