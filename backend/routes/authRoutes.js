const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

const registerRules = [
  body('name').trim().notEmpty().withMessage('Full name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone')
    .trim()
    .custom((value) => {
      const digits = String(value || '').replace(/[\s\-+()]/g, '');
      if (digits.length < 10 || digits.length > 15 || !/^\d+$/.test(digits)) {
        throw new Error('Enter a valid 10–15 digit phone number.');
      }
      return true;
    }),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

router.post('/register', authLimiter, registerRules, validateRequest, authController.register);
router.post('/register/customer', authLimiter, registerRules, validateRequest, (req, res, next) => {
  req.body.role = 'customer';
  return authController.register(req, res, next);
});
router.post('/register/driver', authLimiter, registerRules, validateRequest, (req, res, next) => {
  req.body.role = 'driver';
  return authController.register(req, res, next);
});

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  authController.login
);

router.get('/me', protect, authController.getMe);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required')],
  validateRequest,
  authController.forgotPassword
);

router.post(
  '/contact',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters'),
  ],
  validateRequest,
  authController.submitContactMessage
);

module.exports = router;
