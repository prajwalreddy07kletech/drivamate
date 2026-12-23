const express = require('express');
const driverController = require('../controllers/driverController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadDocument } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Driver portal protected routes (declared before /:id so 'me' and 'bookings' don't collide)
router.get('/me/dashboard', protect, authorizeRoles('driver'), driverController.getDriverDashboard);
router.get('/me/profile', protect, authorizeRoles('driver'), driverController.getDriverDashboard);
router.put('/me/profile', protect, authorizeRoles('driver'), driverController.updateDriverProfile);
router.get('/me/availability', protect, authorizeRoles('driver'), driverController.getAvailability);
router.put('/me/availability', protect, authorizeRoles('driver'), driverController.updateAvailability);
router.get('/me/documents', protect, authorizeRoles('driver'), driverController.getDocuments);
router.post(
  '/me/documents',
  protect,
  authorizeRoles('driver'),
  uploadDocument.single('document'),
  driverController.uploadVerificationDocument
);
router.get('/me/bookings', protect, authorizeRoles('driver'), driverController.getDriverBookings);
router.get('/me/earnings', protect, authorizeRoles('driver'), driverController.getEarnings);

// Protected file access for owning driver or admin
router.get(
  '/documents/:driverProfileId/:docType',
  protect,
  authorizeRoles('driver', 'admin'),
  driverController.viewProtectedDocumentFile
);

// Booking response & trip lifecycle
router.patch('/bookings/:id/accept', protect, authorizeRoles('driver'), driverController.acceptBooking);
router.patch('/bookings/:id/reject', protect, authorizeRoles('driver'), driverController.rejectBooking);
router.patch('/bookings/:id/start', protect, authorizeRoles('driver'), driverController.startTrip);
router.patch('/bookings/:id/complete', protect, authorizeRoles('driver'), driverController.completeTrip);

// Public & Customer Driver Discovery
router.get('/', driverController.getApprovedDrivers);
router.get('/:id', driverController.getDriverById);

module.exports = router;
