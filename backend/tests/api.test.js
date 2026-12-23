require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_drivemate';
process.env.JWT_EXPIRES_IN = '1d';

const assert = require('assert');
const path = require('path');
const fs = require('fs');
const request = require('supertest');

const app = require('../app');
const { connectDB, closePool } = require('../config/db');
const { seedDatabase } = require('../seed');

async function runTests() {
  await connectDB();
  await seedDatabase({ closeConnection: false });

  try {
    // 1. Health check
    const health = await request(app).get('/api/v1/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.success, true);

    // 2. Customer registration & validation checks
    const badReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Bad',
      email: 'not-an-email',
      phone: '123',
      password: '123',
    });
    assert.strictEqual(badReg.status, 400);
    assert.strictEqual(badReg.body.success, false);

    const custReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Kavya Mehta',
      email: 'kavya@test.com',
      phone: '9820099887',
      password: 'password123',
      role: 'customer',
      city: 'Mumbai',
    });
    assert.strictEqual(custReg.status, 201);
    assert(custReg.body.data.token, 'Customer JWT token returned');
    assert(!custReg.body.data.user.password, 'Password must never be exposed');
    const customerToken = custReg.body.data.token;

    // Duplicate email rejected with 409
    const dupReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Kavya Duplicate',
      email: 'kavya@test.com',
      phone: '9820099887',
      password: 'password123',
    });
    assert.strictEqual(dupReg.status, 409);

    // 3. Driver registration -> starts Pending & hidden from search
    const drvReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Vikram Singh',
      email: 'vikram.drv@test.com',
      phone: '9811122233',
      password: 'password123',
      role: 'driver',
      city: 'Pune',
      experience: 6,
      licenseNumber: 'MH12-20180099881',
    });
    assert.strictEqual(drvReg.status, 201);
    assert.strictEqual(drvReg.body.data.driverProfile.verificationStatus, 'pending');
    const newDriverToken = drvReg.body.data.token;
    const newDriverProfileId = drvReg.body.data.driverProfile.id;

    // Verify new pending driver does NOT appear in search
    const publicSearchBefore = await request(app).get('/api/v1/drivers?city=Pune');
    assert.strictEqual(publicSearchBefore.status, 200);
    assert(
      !publicSearchBefore.body.data.drivers.some((d) => Number(d.id) === Number(newDriverProfileId)),
      'Pending driver must not appear in customer search'
    );

    // 4. Driver document submission (Multer upload + invalid type rejection)
    const tempPdf = path.join(__dirname, 'sample_dl.pdf');
    fs.writeFileSync(tempPdf, '%PDF-1.4\n%Test Driving Licence PDF');
    const tempTxt = path.join(__dirname, 'bad_file.txt');
    fs.writeFileSync(tempTxt, 'not allowed');

    const badUpload = await request(app)
      .post('/api/v1/drivers/me/documents')
      .set('Authorization', `Bearer ${newDriverToken}`)
      .field('docType', 'licence')
      .attach('document', tempTxt);
    assert.strictEqual(badUpload.status, 400);

    const goodUpload = await request(app)
      .post('/api/v1/drivers/me/documents')
      .set('Authorization', `Bearer ${newDriverToken}`)
      .field('docType', 'licence')
      .attach('document', tempPdf);
    assert.strictEqual(goodUpload.status, 200);
    assert.strictEqual(goodUpload.body.data.driverProfile.licenseDocument.status, 'submitted');

    // Customer cannot access driver's protected uploaded document
    const unauthDoc = await request(app)
      .get(`/api/v1/drivers/documents/${newDriverProfileId}/licence`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(unauthDoc.status, 403);

    // 5. Admin login + role guard + driver verification
    const custAdminAccess = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(custAdminAccess.status, 403);

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@drivemate.com',
      password: 'password123',
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.body.data.token;

    const pendingList = await request(app)
      .get('/api/v1/admin/drivers/pending')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(pendingList.status, 200);
    assert(pendingList.body.data.drivers.some((d) => Number(d.id) === Number(newDriverProfileId)));

    // Admin can view protected driver document
    const adminDocRead = await request(app)
      .get(`/api/v1/drivers/documents/${newDriverProfileId}/licence`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(adminDocRead.status, 200);

    // Admin approves new driver
    const approveRes = await request(app)
      .patch(`/api/v1/admin/drivers/${newDriverProfileId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(approveRes.body.data.driverProfile.verificationStatus, 'approved');

    // Now approved driver appears in search
    const publicSearchAfter = await request(app).get('/api/v1/drivers?city=Pune');
    assert(publicSearchAfter.body.data.drivers.some((d) => Number(d.id) === Number(newDriverProfileId)));

    // 6. Customer vehicle management (Add, List, Update, Delete, Ownership guard)
    const addVeh = await request(app)
      .post('/api/v1/customers/vehicles')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        brand: 'Honda',
        model: 'Elevate',
        registrationNumber: 'MH-02-KV-2026',
        vehicleType: 'SUV',
        fuelType: 'Petrol',
        transmission: 'Automatic',
        seatingCapacity: 5,
      });
    assert.strictEqual(addVeh.status, 201);
    const vehicleId = addVeh.body.data.vehicle.id;

    const updateVeh = await request(app)
      .put(`/api/v1/customers/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ color: 'Obsidian Blue' });
    assert.strictEqual(updateVeh.status, 200);
    assert.strictEqual(updateVeh.body.data.vehicle.color, 'Obsidian Blue');

    // Seeded customer cannot delete Kavya's vehicle
    const otherCustLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'customer@drivemate.com',
      password: 'password123',
    });
    const otherCustomerToken = otherCustLogin.body.data.token;
    const otherVehiclesRes = await request(app)
      .get('/api/v1/customers/vehicles')
      .set('Authorization', `Bearer ${otherCustomerToken}`);
    const otherVehicleId = otherVehiclesRes.body.data.vehicles[0].id;

    const stealVeh = await request(app)
      .delete(`/api/v1/customers/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${otherCustomerToken}`);
    assert.strictEqual(stealVeh.status, 403);

    // 7. Booking workflow: create -> prevent booking another customer's vehicle -> accept -> overlap conflict -> start -> complete
    const badVehBooking = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        driverId: newDriverProfileId,
        vehicleId: otherVehicleId,
        pickupLocation: 'Mumbai',
        destination: 'Pune',
        travelDate: '2026-12-30',
        pickupTime: '09:00',
        tripType: 'outstation',
        estimatedDuration: 1,
      });
    assert.strictEqual(badVehBooking.status, 403);

    const createBk = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        driverId: newDriverProfileId,
        vehicleId,
        pickupLocation: 'Bandra, Mumbai',
        destination: 'Kothrud, Pune',
        travelDate: '2026-12-30',
        pickupTime: '09:00',
        tripType: 'outstation',
        estimatedDuration: 2,
        specialInstructions: 'Smooth cruising please',
      });
    assert.strictEqual(createBk.status, 201);
    assert.strictEqual(createBk.body.data.booking.bookingStatus, 'pending');
    assert(createBk.body.data.fareBreakdown.totalFare > 0);
    const bookingId = createBk.body.data.booking.id;

    // Invalid status transition: cannot complete before confirming
    const earlyComplete = await request(app)
      .patch(`/api/v1/drivers/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${newDriverToken}`);
    assert.strictEqual(earlyComplete.status, 400);

    // Invalid review before completion
    const earlyReview = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, rating: 5, comment: 'Too early' });
    assert.strictEqual(earlyReview.status, 400);

    // Driver accepts booking
    const acceptRes = await request(app)
      .patch(`/api/v1/drivers/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${newDriverToken}`);
    assert.strictEqual(acceptRes.status, 200);
    assert.strictEqual(acceptRes.body.data.booking.bookingStatus, 'confirmed');

    // Overlapping booking on same date/slot rejected with 409
    const overlapBk = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        driverId: newDriverProfileId,
        vehicleId,
        pickupLocation: 'Mumbai',
        destination: 'Lonavala',
        travelDate: '2026-12-30',
        pickupTime: '10:00',
        tripType: 'one-way',
      });
    assert.strictEqual(overlapBk.status, 409);

    // Driver starts & completes trip
    const startRes = await request(app)
      .patch(`/api/v1/drivers/bookings/${bookingId}/start`)
      .set('Authorization', `Bearer ${newDriverToken}`);
    assert.strictEqual(startRes.status, 200);
    assert.strictEqual(startRes.body.data.booking.bookingStatus, 'started');

    const completeRes = await request(app)
      .patch(`/api/v1/drivers/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${newDriverToken}`);
    assert.strictEqual(completeRes.status, 200);
    assert.strictEqual(completeRes.body.data.booking.bookingStatus, 'completed');

    // 8. Review submission + duplicate review prevention
    const revRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, rating: 5, comment: 'Outstanding safe highway driving!' });
    assert.strictEqual(revRes.status, 201);

    const dupRev = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, rating: 4, comment: 'Duplicate attempt' });
    assert.strictEqual(dupRev.status, 409);

    // 9. Second booking -> Simulated Failed Payment -> Retry Success -> Customer Cancellation -> Refunded
    const bk2 = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        driverId: newDriverProfileId,
        vehicleId,
        pickupLocation: 'Mumbai',
        destination: 'Nashik',
        travelDate: '2026-12-31',
        pickupTime: '08:00',
        tripType: 'round-trip',
      });
    assert.strictEqual(bk2.status, 201);
    const bk2Id = bk2.body.data.booking.id;

    const failPay = await request(app)
      .post('/api/v1/payments/simulate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId: bk2Id, paymentMethod: 'Credit Card', outcome: 'failed' });
    assert.strictEqual(failPay.status, 200);
    assert.strictEqual(failPay.body.data.payment.paymentStatus, 'failed');

    const simPay = await request(app)
      .post('/api/v1/payments/simulate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId: bk2Id, paymentMethod: 'UPI', outcome: 'paid' });
    assert.strictEqual(simPay.status, 200);
    assert.strictEqual(simPay.body.data.payment.paymentStatus, 'paid');

    const cancelRes = await request(app)
      .patch(`/api/v1/bookings/${bk2Id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.body.data.booking.bookingStatus, 'cancelled');
    assert.strictEqual(cancelRes.body.data.booking.paymentStatus, 'refunded');

    // 10. Notifications & Mark all as read
    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(notifRes.status, 200);
    assert(notifRes.body.data.notifications.length >= 2);

    const readAllRes = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(readAllRes.status, 200);

    // 11. Complaints & Admin resolution
    const cmpRes = await request(app)
      .post('/api/v1/customers/complaints')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        subject: 'Toll receipt copy needed',
        description: 'Requesting copy of expressway toll slip for reimbursement.',
      });
    assert.strictEqual(cmpRes.status, 201);
    const cmpId = cmpRes.body.data.complaint.id;

    const adminResolve = await request(app)
      .patch(`/api/v1/admin/complaints/${cmpId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved', adminResponse: 'Provided digital receipt.' });
    assert.strictEqual(adminResolve.status, 200);
    assert.strictEqual(adminResolve.body.data.complaint.status, 'resolved');

    // 12. Admin Dashboard KPIs
    const adminDash = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(adminDash.status, 200);
    assert(adminDash.body.data.stats.totalCustomers >= 6);
    assert(adminDash.body.data.stats.totalDrivers >= 11);

    // Cleanup temp test files and restore clean seeded database
    fs.unlinkSync(tempPdf);
    fs.unlinkSync(tempTxt);
    await seedDatabase({ closeConnection: false });

    console.log('ALL 12 MYSQL BACKEND INTEGRATION TEST SUITES PASSED!');
  } finally {
    await closePool();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
