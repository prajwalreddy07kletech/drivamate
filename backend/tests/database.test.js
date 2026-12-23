require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'db_test_jwt_secret';

const assert = require('assert');
const { connectDB, query, closePool } = require('../config/db');
const { seedDatabase } = require('../seed');

const UserModel = require('../models/User');
const VehicleModel = require('../models/Vehicle');
const DriverModel = require('../models/DriverProfile');
const BookingModel = require('../models/Booking');
const ReviewModel = require('../models/Review');
const PaymentModel = require('../models/Payment');
const NotificationModel = require('../models/Notification');
const ComplaintModel = require('../models/Complaint');

async function runDatabaseTests() {
  await connectDB();

  try {
    // 1. Seed initial sample data & verify exact counts in MySQL drivemate_db
    await seedDatabase({ closeConnection: false });

    const [
      adminRows,
      customerRows,
      driverUserRows,
      driverRows,
      vehicleRows,
      bookingRows,
      reviewRows,
      paymentRows,
      notifRows,
      complaintRows,
    ] = await Promise.all([
      query("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'"),
      query("SELECT COUNT(*) AS c FROM users WHERE role = 'customer'"),
      query("SELECT COUNT(*) AS c FROM users WHERE role = 'driver'"),
      query('SELECT COUNT(*) AS c FROM drivers'),
      query('SELECT COUNT(*) AS c FROM vehicles'),
      query('SELECT COUNT(*) AS c FROM bookings'),
      query('SELECT COUNT(*) AS c FROM reviews'),
      query('SELECT COUNT(*) AS c FROM payments'),
      query('SELECT COUNT(*) AS c FROM notifications'),
      query('SELECT COUNT(*) AS c FROM complaints'),
    ]);

    assert.strictEqual(Number(adminRows[0].c), 1, 'Seed should create 1 admin');
    assert.strictEqual(Number(customerRows[0].c), 5, 'Seed should create 5 customers');
    assert.strictEqual(Number(driverUserRows[0].c), 10, 'Seed should create 10 driver users');
    assert.strictEqual(Number(driverRows[0].c), 10, 'Seed should create 10 driver rows');
    assert.strictEqual(Number(vehicleRows[0].c), 5, 'Seed should create 5 vehicles');
    assert.strictEqual(Number(bookingRows[0].c), 15, 'Seed should create 15 bookings');
    assert.strictEqual(Number(reviewRows[0].c), 10, 'Seed should create 10 reviews');
    assert(Number(paymentRows[0].c) >= 15, 'Seed should create sample payments');
    assert(Number(notifRows[0].c) >= 5, 'Seed should create sample notifications');
    assert(Number(complaintRows[0].c) >= 2, 'Seed should create sample complaints');

    // 2. Customer registration + password hashing + hidden password field
    const customer = await UserModel.create({
      name: 'MySQL Test Customer',
      email: 'mysql.customer@test.com',
      phone: '9820011122',
      password: 'password123',
      role: 'customer',
      city: 'Mumbai',
    });
    assert.strictEqual(customer.password, undefined, 'Password must never be exposed');
    const withPass = await UserModel.findById(customer.id, { includePassword: true });
    assert.notStrictEqual(withPass.password, 'password123', 'Password must be hashed');
    assert.strictEqual(await UserModel.comparePassword('password123', withPass.password), true);

    // 3. Driver registration + DriverProfile creation
    const driverUser = await UserModel.create({
      name: 'MySQL Test Driver',
      email: 'mysql.driver@test.com',
      phone: '9820033344',
      password: 'password123',
      role: 'driver',
      city: 'Pune',
    });
    const driverProfile = await DriverModel.create({
      userId: driverUser.id,
      experience: 7,
      licenseNumber: 'MH12-20170055443',
      city: 'Pune',
    });
    assert.strictEqual(driverProfile.verificationStatus, 'pending');

    // 4. Vehicle insertion & duplicate prevention (ER_DUP_ENTRY)
    const vehicle = await VehicleModel.create({
      ownerId: customer.id,
      vehicleType: 'SUV',
      brand: 'Mahindra',
      model: 'XUV700',
      registrationNumber: 'mh-12-db-7000',
      fuelType: 'Diesel',
      transmission: 'Automatic',
    });
    assert.strictEqual(vehicle.registrationNumber, 'MH-12-DB-7000');

    await assert.rejects(
      () =>
        UserModel.create({
          name: 'Dup Email',
          email: 'mysql.customer@test.com',
          phone: '9800000000',
          password: 'password123',
        }),
      (err) => err.code === 'ER_DUP_ENTRY'
    );

    await assert.rejects(
      () =>
        VehicleModel.create({
          ownerId: customer.id,
          vehicleType: 'Sedan',
          brand: 'Honda',
          model: 'City',
          registrationNumber: 'MH-12-DB-7000',
          fuelType: 'Petrol',
        }),
      (err) => err.code === 'ER_DUP_ENTRY'
    );

    // 5. Driver verification + Booking + Payment + Review + Notification + Complaint
    await DriverModel.updateById(driverProfile.id, { verificationStatus: 'approved' });

    const booking = await BookingModel.create({
      bookingCode: 'BK-9901',
      customerId: customer.id,
      driverId: driverUser.id,
      driverProfileId: driverProfile.id,
      vehicleId: vehicle.id,
      pickupLocation: 'Pune Station',
      destination: 'Mahabaleshwar',
      travelDate: '2026-12-30',
      pickupTime: '08:00',
      timeSlot: 'Morning (6 AM - 12 PM)',
      tripType: 'outstation',
      estimatedDuration: 2,
      fare: 3050,
    });
    assert.strictEqual(booking.bookingStatus, 'pending');

    await BookingModel.updateById(booking.id, { bookingStatus: 'completed' });

    const failedPay = await PaymentModel.create({
      bookingId: booking.id,
      customerId: customer.id,
      driverId: driverUser.id,
      amount: booking.fare,
      paymentMethod: 'Credit Card',
      transactionId: 'PAY-FAIL-9901',
      paymentStatus: 'failed',
    });
    assert.strictEqual(failedPay.paymentStatus, 'failed');

    const paidPay = await PaymentModel.create({
      bookingId: booking.id,
      customerId: customer.id,
      driverId: driverUser.id,
      amount: booking.fare,
      paymentMethod: 'UPI',
      transactionId: 'PAY-PAID-9901',
      paymentStatus: 'paid',
    });
    assert.strictEqual(paidPay.paymentStatus, 'paid');

    await ReviewModel.create({
      customerId: customer.id,
      driverId: driverUser.id,
      bookingId: booking.id,
      rating: 5,
      comment: 'Excellent highway driving!',
    });

    await assert.rejects(
      () =>
        ReviewModel.create({
          customerId: customer.id,
          driverId: driverUser.id,
          bookingId: booking.id,
          rating: 4,
        }),
      (err) => err.code === 'ER_DUP_ENTRY'
    );

    const notif = await NotificationModel.create({
      recipientId: customer.id,
      title: 'Trip Completed',
      message: 'Thanks for riding with DriveMate.',
      type: 'booking',
    });
    assert.strictEqual(notif.isRead, false);

    const complaint = await ComplaintModel.create({
      complaintCode: 'CMP-9901',
      customerId: customer.id,
      bookingId: booking.id,
      subject: 'Late arrival',
      description: 'Driver arrived 15 minutes late.',
      status: 'open',
    });
    const closedCmp = await ComplaintModel.updateById(complaint.id, {
      status: 'closed',
      adminResponse: 'Issue resolved with customer.',
    });
    assert.strictEqual(closedCmp.status, 'closed');

    // Re-seed clean state at end so demo database stays pristine
    await seedDatabase({ closeConnection: false });

    console.log('ALL MYSQL DATABASE VERIFICATION TESTS PASSED (WampServer drivemate_db)!');
  } finally {
    await closePool();
  }
}

runDatabaseTests().catch((err) => {
  console.error('MYSQL DATABASE TEST FAILED:', err);
  process.exit(1);
});
