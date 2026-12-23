const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/driver/:driverId', reviewController.getDriverReviews);

router.use(protect);

router.get('/my-reviews', authorizeRoles('customer', 'driver'), reviewController.getMyReviews);
router.post(
  '/',
  authorizeRoles('customer'),
  [
    body('bookingId').notEmpty().withMessage('Booking ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  ],
  validateRequest,
  reviewController.submitReview
);

module.exports = router;
