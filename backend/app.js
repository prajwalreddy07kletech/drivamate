const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const driverRoutes = require('./routes/driverRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const locationRoutes = require('./routes/locationRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { ApiResponse } = require('./utils/ApiResponse');

const app = express();

// Trust Railway / reverse proxy headers for rate limiting
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration for frontend React + Vite URL
const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const devLocalOrigins =
  process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174'];

const allowedOrigins = Array.from(new Set([...configuredOrigins, ...devLocalOrigins]));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

// Body parsers (allow up to 5mb for base64 avatar previews if sent via JSON)
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Root & API base info
app.get('/', (req, res) => {
  return ApiResponse.success(res, 200, 'DriveMate Backend Server is running', {
    apiBase: '/api/v1',
    health: '/api/v1/health',
    drivers: '/api/v1/drivers',
  });
});

app.get('/api/v1', (req, res) => {
  return ApiResponse.success(res, 200, 'DriveMate API v1 is running', {
    service: 'DriveMate Backend',
    endpoints: [
      'GET /api/v1/health',
      'GET /api/v1/drivers',
      'POST /api/v1/auth/login',
      'POST /api/v1/auth/register/customer',
      'POST /api/v1/auth/register/driver',
      'GET /api/v1/customers/dashboard',
      'GET /api/v1/drivers/me/dashboard',
      'GET /api/v1/admin/dashboard',
    ],
  });
});

// Health check
app.get('/api/v1/health', (req, res) => {
  return ApiResponse.success(res, 200, 'DriveMate API is healthy', {
    service: 'DriveMate Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Mount /api/v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/drivers', driverRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/locations', locationRoutes);

// 404 & Centralized Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
