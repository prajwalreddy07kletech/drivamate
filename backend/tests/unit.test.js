process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'unit_test_secret_drivemate';
process.env.JWT_EXPIRES_IN = '1d';

const assert = require('assert');
const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = require('../app');
const { calculateFare, getTimeSlotFromTime, normalizeTripType } = require('../utils/fareCalculator');
const generateToken = require('../utils/generateToken');

async function runUnitTests() {
  // 1. Health & Security Headers (Helmet + CORS)
  const health = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'http://localhost:5173');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.body.success, true);
  assert.strictEqual(health.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert(health.headers['x-content-type-options'], 'Helmet security headers present');

  // 2. 404 JSON format
  const notFound = await request(app).get('/api/v1/non-existent-route');
  assert.strictEqual(notFound.status, 404);
  assert.strictEqual(notFound.body.success, false);

  // 3. Validation checks on auth endpoints
  const badReg = await request(app).post('/api/v1/auth/register').send({
    name: '',
    email: 'invalid',
    phone: '12',
    password: '123',
  });
  assert.strictEqual(badReg.status, 400);
  assert.strictEqual(badReg.body.success, false);

  const badLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'invalid-email',
    password: '',
  });
  assert.strictEqual(badLogin.status, 400);

  // 4. Protected routes enforce 401 when JWT missing/invalid
  const unauthRoutes = [
    ['get', '/api/v1/auth/me'],
    ['get', '/api/v1/customers/dashboard'],
    ['get', '/api/v1/customers/vehicles'],
    ['post', '/api/v1/bookings'],
    ['get', '/api/v1/bookings/my-bookings'],
    ['get', '/api/v1/drivers/me/dashboard'],
    ['get', '/api/v1/admin/dashboard'],
    ['get', '/api/v1/notifications'],
    ['get', '/api/v1/payments/my-payments'],
  ];

  for (const [method, url] of unauthRoutes) {
    const res = await request(app)[method](url);
    assert.strictEqual(res.status, 401, `Expected 401 for unauthenticated ${method.toUpperCase()} ${url}`);
    assert.strictEqual(res.body.success, false);
  }

  // Invalid JWT token rejected with 401
  const badJwt = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', 'Bearer invalid.jwt.token');
  assert.strictEqual(badJwt.status, 401);

  // 5. Bcrypt & JWT Token Utility
  const hash = await bcrypt.hash('password123', 10);
  assert(hash !== 'password123', 'Password hashed');
  assert.strictEqual(await bcrypt.compare('password123', hash), true);
  assert.strictEqual(await bcrypt.compare('wrong', hash), false);

  const token = generateToken({ id: 42, role: 'customer' });
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  assert.strictEqual(decoded.id, 42);
  assert.strictEqual(decoded.role, 'customer');

  // 6. Centralized Fare Calculator & Time Slots
  assert.strictEqual(normalizeTripType('One Way'), 'one-way');
  assert.strictEqual(normalizeTripType('Round Trip'), 'round-trip');
  assert.strictEqual(getTimeSlotFromTime('08:30'), 'Morning (6 AM - 12 PM)');
  assert.strictEqual(getTimeSlotFromTime('14:00'), 'Afternoon (12 PM - 6 PM)');
  assert.strictEqual(getTimeSlotFromTime('20:00'), 'Evening (6 PM - 11 PM)');

  const outstationFare = calculateFare({
    dailyRate: 1450,
    tripBaseRate: 950,
    tripType: 'Outstation',
    estimatedDuration: 2,
  });
  assert.strictEqual(outstationFare.totalFare, 3350);
  assert.strictEqual(outstationFare.breakdown.outstationAllowance, 450);

  const oneWayFare = calculateFare({
    dailyRate: 1450,
    tripBaseRate: 950,
    tripType: 'One Way',
    estimatedDuration: 1,
  });
  assert.strictEqual(oneWayFare.totalFare, 950);

  console.log('ALL BACKEND UNIT & HTTP ROUTE GUARD TESTS PASSED (6/6 suites)');
}

runUnitTests().catch((err) => {
  console.error('UNIT TEST FAILED:', err);
  process.exit(1);
});
