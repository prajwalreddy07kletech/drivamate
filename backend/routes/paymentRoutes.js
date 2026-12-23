const express = require('express');
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my-payments', authorizeRoles('customer', 'driver'), paymentController.getMyPayments);
router.get('/:bookingId', paymentController.getPaymentByBooking);
router.post(
  '/simulate',
  authorizeRoles('customer'),
  [
    body('bookingId').notEmpty().withMessage('Booking ID is required'),
    body('paymentMethod')
      .optional()
      .isIn(['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Wallet'])
      .withMessage('Invalid payment method'),
    body('outcome')
      .optional()
      .isIn(['paid', 'failed'])
      .withMessage('Outcome must be paid or failed'),
  ],
  validateRequest,
  paymentController.simulatePayment
);

module.exports = router;
