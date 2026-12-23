const express = require('express');
const { body } = require('express-validator');
const customerController = require('../controllers/customerController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('customer'));

router.get('/dashboard', customerController.getCustomerDashboard);
router.get('/profile', customerController.getProfile);
router.put('/profile', customerController.updateProfile);

router.patch(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  validateRequest,
  customerController.changePassword
);

router.get('/vehicles', customerController.getVehicles);
router.post(
  '/vehicles',
  [
    body('brand').trim().notEmpty().withMessage('Vehicle brand is required'),
    body('model').trim().notEmpty().withMessage('Vehicle model is required'),
    body('registrationNumber').trim().notEmpty().withMessage('Registration number is required'),
    body('vehicleType').isIn(['Sedan', 'SUV', 'Hatchback', 'MPV', 'Luxury']).withMessage('Invalid vehicle type'),
    body('fuelType').isIn(['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid']).withMessage('Invalid fuel type'),
  ],
  validateRequest,
  customerController.addVehicle
);
router.put('/vehicles/:id', customerController.updateVehicle);
router.delete('/vehicles/:id', customerController.deleteVehicle);

router.post(
  '/complaints',
  [
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
  ],
  validateRequest,
  customerController.submitComplaint
);

module.exports = router;
