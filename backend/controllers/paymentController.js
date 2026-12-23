const BookingModel = require('../models/Booking');
const PaymentModel = require('../models/Payment');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { createNotification } = require('../utils/notificationHelper');

const getMyPayments = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const filter =
    req.user.role === 'driver'
      ? { driverId: req.user.id, page, limit }
      : { customerId: req.user.id, page, limit };

  const { payments, total } = await PaymentModel.findAll(filter);

  return ApiResponse.success(res, 200, 'Payment history fetched', {
    payments,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const getPaymentByBooking = asyncHandler(async (req, res, next) => {
  const payment = await PaymentModel.findLatestByBooking(req.params.bookingId);
  if (!payment) {
    return next(new AppError('Payment record not found.', 404));
  }

  const userId = Number(req.user.id);
  if (
    req.user.role !== 'admin' &&
    Number(payment.customer.id || payment.customer) !== userId &&
    Number(payment.driver.id || payment.driver) !== userId
  ) {
    return next(new AppError('Not authorized to view this payment.', 403));
  }

  return ApiResponse.success(res, 200, 'Payment fetched', { payment });
});

const simulatePayment = asyncHandler(async (req, res, next) => {
  const { bookingId, paymentMethod = 'UPI', outcome = 'paid' } = req.body;
  const targetOutcome = String(outcome).toLowerCase() === 'failed' ? 'failed' : 'paid';

  const booking = await BookingModel.findByIdOrCode(bookingId);
  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  if (Number(booking.customer.id || booking.customer) !== Number(req.user.id)) {
    return next(new AppError('You can only pay for your own bookings.', 403));
  }

  if (['cancelled', 'rejected'].includes(booking.bookingStatus)) {
    return next(new AppError('Cannot pay for a cancelled or rejected booking.', 400));
  }

  if (booking.paymentStatus === 'paid') {
    return next(new AppError('This booking has already been paid.', 409));
  }

  await BookingModel.updateById(booking.id, { paymentStatus: targetOutcome });

  let payment = await PaymentModel.findPendingByBooking(booking.id);
  if (payment) {
    payment = await PaymentModel.updateById(payment.id, {
      paymentStatus: targetOutcome,
      paymentMethod,
      paymentDate: new Date(),
    });
  } else {
    payment = await PaymentModel.create({
      bookingId: booking.id,
      customerId: booking.customer.id || booking.customer,
      driverId: booking.driver.id || booking.driver,
      amount: booking.fare,
      paymentMethod,
      transactionId: `PAY-${Math.floor(5100 + Math.random() * 4800)}-${Date.now().toString().slice(-4)}`,
      paymentStatus: targetOutcome,
      paymentDate: new Date(),
    });
  }

  await createNotification({
    recipient: req.user.id,
    title: targetOutcome === 'paid' ? 'Simulated Payment Successful' : 'Simulated Payment Failed',
    message:
      targetOutcome === 'paid'
        ? `Payment ${payment.transactionId} for booking ${booking.bookingCode} (${paymentMethod}) marked Paid.`
        : `Simulated payment ${payment.transactionId} for booking ${booking.bookingCode} failed. You can retry anytime.`,
    type: 'payment',
  });

  return ApiResponse.success(
    res,
    200,
    targetOutcome === 'paid' ? 'Simulated payment successful' : 'Simulated payment failed',
    { payment }
  );
});

module.exports = {
  getMyPayments,
  getPaymentByBooking,
  simulatePayment,
};
