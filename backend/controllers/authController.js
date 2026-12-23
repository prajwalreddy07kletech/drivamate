const UserModel = require('../models/User');
const DriverModel = require('../models/DriverProfile');
const ContactMessageModel = require('../models/ContactMessage');
const generateToken = require('../utils/generateToken');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { createNotification } = require('../utils/notificationHelper');

async function notifyAllAdmins({ title, message, type = 'system' }) {
  const admins = await UserModel.findActiveAdmins();
  await Promise.all(
    admins.map((admin) =>
      createNotification({
        recipient: admin.id,
        title,
        message,
        type,
      })
    )
  );
}

const register = asyncHandler(async (req, res, next) => {
  const {
    name,
    email,
    phone,
    password,
    role = 'customer',
    city,
    experience,
    licenseNumber,
    licenceNumber,
    description,
    serviceAreas,
  } = req.body;

  const targetRole = role === 'driver' ? 'driver' : 'customer';
  if (req.body.role && !['customer', 'driver'].includes(req.body.role)) {
    return next(new AppError('Public registration only supports customer or driver roles.', 400));
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await UserModel.findByEmail(normalizedEmail);
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const licNum = (licenseNumber || licenceNumber || '').trim().toUpperCase();
  if (targetRole === 'driver') {
    if (!licNum) {
      return next(new AppError('Driving licence number is required for driver registration.', 400));
    }
    const existingLic = await DriverModel.findByLicenseNumber(licNum);
    if (existingLic) {
      return next(new AppError('A driver with this driving licence number already exists.', 409));
    }
  }

  const user = await UserModel.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    password,
    role: targetRole,
    city: (city || 'Mumbai').trim(),
  });

  let driverProfile = null;
  try {
    if (targetRole === 'driver') {
      driverProfile = await DriverModel.create({
        userId: user.id,
        experience: Math.max(1, Number(experience) || 1),
        licenseNumber: licNum,
        city: (city || 'Mumbai').trim(),
        serviceAreas: Array.isArray(serviceAreas) ? serviceAreas : [(city || 'Mumbai').trim()],
        description: description?.trim() || 'Registered professional driver awaiting administrator verification.',
        verificationStatus: 'pending',
      });

      await createNotification({
        recipient: user.id,
        title: 'Application Received — Pending Verification',
        message: 'Please upload your Driving Licence and Identity Proof in the Documents tab for admin approval.',
        type: 'verification',
      });

      await notifyAllAdmins({
        title: 'New Driver Pending Verification',
        message: `${user.name} (${driverProfile.city}) registered as a driver and awaits document review.`,
        type: 'verification',
      });
    } else {
      await createNotification({
        recipient: user.id,
        title: 'Welcome to DriveMate!',
        message: 'Add your personal car in My Vehicles and book a verified professional driver anytime.',
        type: 'system',
      });

      await notifyAllAdmins({
        title: 'New Customer Registered',
        message: `${user.name} joined DriveMate as a Customer.`,
        type: 'system',
      });
    }
  } catch (err) {
    // Roll back orphan user row if profile/notification creation fails
    await UserModel.deleteById(user.id).catch(() => {});
    return next(err);
  }

  const token = generateToken(user);

  return ApiResponse.success(res, 201, `${targetRole === 'driver' ? 'Driver' : 'Customer'} registered successfully`, {
    token,
    user,
    driverProfile,
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  const userWithPassword = await UserModel.findByEmail(normalizedEmail, { includePassword: true });
  if (!userWithPassword) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const isMatch = await UserModel.comparePassword(password, userWithPassword.password);
  if (!isMatch) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (!userWithPassword.isActive) {
    return next(new AppError('This account has been suspended by the administrator.', 403));
  }

  const { password: _removed, ...safeUser } = userWithPassword;

  let driverProfile = null;
  if (safeUser.role === 'driver') {
    driverProfile = await DriverModel.findByUserId(safeUser.id);
  }

  const token = generateToken(safeUser);

  return ApiResponse.success(res, 200, 'Login successful', {
    token,
    user: safeUser,
    driverProfile,
  });
});

const getMe = asyncHandler(async (req, res) => {
  let driverProfile = null;
  if (req.user.role === 'driver') {
    driverProfile = await DriverModel.findByUserId(req.user.id);
  }
  return ApiResponse.success(res, 200, 'Current user fetched', {
    user: req.user,
    driverProfile,
  });
});

const forgotPassword = asyncHandler(async (req, res, next) => {
  const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
  const user = await UserModel.findByEmail(normalizedEmail);
  if (!user) {
    return next(new AppError('No account found with that email address.', 404));
  }
  return ApiResponse.success(res, 200, `Demo password reset instructions generated for ${normalizedEmail}.`, {
    email: normalizedEmail,
  });
});

const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  const contact = await ContactMessageModel.create({ name, email, subject, message });

  await notifyAllAdmins({
    title: 'New Contact Inquiry',
    message: `${name} (${email}) sent a message: "${subject}"`,
    type: 'system',
  });

  return ApiResponse.success(res, 201, 'Contact message submitted successfully', { contact });
});

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  submitContactMessage,
};
