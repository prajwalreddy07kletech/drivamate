const express = require('express');
const { body } = require('express-validator');
const bookingController = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/calculate-fare', bookingController.calculateFarePreview);

router.post(
  '/',
  authorizeRoles('customer'),
  [
    body('driverId').notEmpty().withMessage('Driver selection is required'),
    body('vehicleId').notEmpty().withMessage('Personal vehicle selection is required'),
    body('pickupLocation').trim().notEmpty().withMessage('Pickup location is required'),
    body('destination').trim().notEmpty().withMessage('Destination is required'),
    body('pickupTime').notEmpty().withMessage('Pickup time is required'),
  ],
  validateRequest,
  bookingController.createBooking
);

router.get('/my-bookings', authorizeRoles('customer'), bookingController.getMyBookings);
router.get('/:id', bookingController.getBookingById);
router.patch('/:id/cancel', authorizeRoles('customer'), bookingController.cancelBooking);

module.exports = router;
