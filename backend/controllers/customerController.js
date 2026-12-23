const UserModel = require('../models/User');
const VehicleModel = require('../models/Vehicle');
const BookingModel = require('../models/Booking');
const PaymentModel = require('../models/Payment');
const ReviewModel = require('../models/Review');
const NotificationModel = require('../models/Notification');
const ComplaintModel = require('../models/Complaint');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { createNotification } = require('../utils/notificationHelper');

const getCustomerDashboard = asyncHandler(async (req, res) => {
  const customerId = req.user.id;
  const [bookingsRes, vehicles, paymentsRes, reviews, notificationsRes] = await Promise.all([
    BookingModel.findAll({ customerId }),
    VehicleModel.findByOwner(customerId),
    PaymentModel.findAll({ customerId }),
    ReviewModel.findByCustomer(customerId),
    NotificationModel.findByRecipient(customerId),
  ]);

  return ApiResponse.success(res, 200, 'Customer dashboard fetched', {
    customer: req.user,
    bookings: bookingsRes.bookings,
    vehicles,
    payments: paymentsRes.payments,
    reviews,
    notifications: notificationsRes.notifications,
  });
});

const getProfile = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, 200, 'Customer profile fetched', {
    customer: req.user,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'city', 'address', 'profileImage', 'preferences'];
  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const updated = await UserModel.updateById(req.user.id, updates);

  return ApiResponse.success(res, 200, 'Profile updated successfully', {
    customer: updated,
  });
});

const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const userWithPass = await UserModel.findById(req.user.id, { includePassword: true });

  const isMatch = await UserModel.comparePassword(currentPassword, userWithPass.password);
  if (!isMatch) {
    return next(new AppError('Current password is incorrect.', 400));
  }

  await UserModel.updateById(req.user.id, { password: newPassword });

  return ApiResponse.success(res, 200, 'Password updated successfully');
});

const getVehicles = asyncHandler(async (req, res) => {
  const vehicles = await VehicleModel.findByOwner(req.user.id);
  return ApiResponse.success(res, 200, 'Customer vehicles fetched', { vehicles });
});

const addVehicle = asyncHandler(async (req, res) => {
  const { brand, model, registrationNumber, vehicleType, fuelType, transmission, seatingCapacity, color } =
    req.body;

  const vehicle = await VehicleModel.create({
    ownerId: req.user.id,
    brand,
    model,
    registrationNumber,
    vehicleType,
    fuelType,
    transmission: transmission || 'Manual',
    seatingCapacity: Number(seatingCapacity) || 5,
    color: color || 'Metallic Silver',
  });

  return ApiResponse.success(res, 201, 'Vehicle added successfully', { vehicle });
});

const updateVehicle = asyncHandler(async (req, res, next) => {
  const vehicle = await VehicleModel.findById(req.params.id);
  if (!vehicle) {
    return next(new AppError('Vehicle not found.', 404));
  }
  if (Number(vehicle.ownerId) !== Number(req.user.id)) {
    return next(new AppError('You are not authorized to edit this vehicle.', 403));
  }

  const updated = await VehicleModel.updateById(vehicle.id, req.body);
  return ApiResponse.success(res, 200, 'Vehicle updated successfully', { vehicle: updated });
});

const deleteVehicle = asyncHandler(async (req, res, next) => {
  const vehicle = await VehicleModel.findById(req.params.id);
  if (!vehicle) {
    return next(new AppError('Vehicle not found.', 404));
  }
  if (Number(vehicle.ownerId) !== Number(req.user.id)) {
    return next(new AppError('You are not authorized to delete this vehicle.', 403));
  }

  await VehicleModel.deleteById(vehicle.id);
  return ApiResponse.success(res, 200, 'Vehicle deleted successfully');
});

const submitComplaint = asyncHandler(async (req, res, next) => {
  const { bookingId, subject, description, category } = req.body;

  let bookingRef = null;
  if (bookingId && bookingId !== 'General') {
    const found = await BookingModel.findByIdOrCode(bookingId);
    if (!found) {
      return next(new AppError('Referenced booking not found.', 404));
    }
    if (Number(found.customer.id || found.customer) !== Number(req.user.id)) {
      return next(new AppError('You can only file complaints for your own bookings.', 403));
    }
    bookingRef = found.id;
  }

  const complaint = await ComplaintModel.create({
    complaintCode: `CMP-${Math.floor(305 + Math.random() * 690)}`,
    customerId: req.user.id,
    bookingId: bookingRef,
    category: category || 'Service',
    subject,
    description,
    status: 'open',
  });

  const admins = await UserModel.findActiveAdmins();
  await Promise.all(
    admins.map((admin) =>
      createNotification({
        recipient: admin.id,
        title: 'New Customer Complaint',
        message: `${req.user.name} raised ${complaint.complaintCode}: ${complaint.subject}`,
        type: 'system',
      })
    )
  );

  return ApiResponse.success(res, 201, 'Complaint submitted successfully', { complaint });
});

module.exports = {
  getCustomerDashboard,
  getProfile,
  updateProfile,
  changePassword,
  getVehicles,
  addVehicle,
  updateVehicle,
  deleteVehicle,
  submitComplaint,
};
