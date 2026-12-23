const express = require('express');
const adminController = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/analytics', adminController.getAnalytics);

router.get('/drivers/pending', adminController.getPendingDrivers);
router.get('/drivers', adminController.getAllDrivers);
router.patch('/drivers/:id/approve', adminController.approveDriver);
router.patch('/drivers/:id/reject', adminController.rejectDriver);

router.get('/customers', adminController.getAllCustomers);
router.get('/users/:id', adminController.getUserDetails);
router.patch('/users/:id/toggle-status', adminController.toggleUserStatus);
router.delete('/users/:id', adminController.deleteUserAccount);

router.get('/bookings', adminController.getAllBookings);
router.get('/bookings/:id', adminController.getBookingDetails);
router.patch('/bookings/:id/status', adminController.updateBookingStatusAdmin);

router.get('/payments', adminController.getAllPayments);
router.get('/complaints', adminController.getAllComplaints);
router.patch('/complaints/:id', adminController.updateComplaint);

module.exports = router;
