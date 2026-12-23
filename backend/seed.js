require('dotenv').config();
const { connectDB, getPool, closePool } = require('./config/db');
const UserModel = require('./models/User');
const VehicleModel = require('./models/Vehicle');
const DriverModel = require('./models/DriverProfile');
const BookingModel = require('./models/Booking');
const ReviewModel = require('./models/Review');
const PaymentModel = require('./models/Payment');
const NotificationModel = require('./models/Notification');
const ComplaintModel = require('./models/Complaint');

const DEMO_PASSWORD = 'password123';

async function seedDatabase({ closeConnection = true } = {}) {
  await connectDB();

  // Clear tables cleanly on a single connection in FK-safe order
  const conn = await getPool().getConnection();
  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    const tables = [
      'contact_messages',
      'complaints',
      'notifications',
      'payments',
      'reviews',
      'bookings',
      'vehicles',
      'drivers',
      'users',
    ];
    for (const tbl of tables) {
      await conn.query(`TRUNCATE TABLE ${tbl}`);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  } finally {
    conn.release();
  }

  // 1. Seed 1 Administrator
  const admin = await UserModel.create({
    name: 'Vikramaditya Rao',
    email: 'admin@drivemate.com',
    phone: '+91 99999 10001',
    password: DEMO_PASSWORD,
    role: 'admin',
    city: 'Mumbai',
  });

  // 2. Seed 5 Customers
  const customerSeed = [
    {
      name: 'Aarav Sharma',
      email: 'customer@drivemate.com',
      phone: '+91 98201 44510',
      city: 'Mumbai',
      address: '402 Sea Breeze Residency, Bandra West, Mumbai',
      isActive: true,
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '+91 98450 22190',
      city: 'Bengaluru',
      address: '14 Indiranagar 100ft Road, Bengaluru',
      isActive: true,
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan.k@example.com',
      phone: '+91 97654 11209',
      city: 'Pune',
      address: '88 Kothrud Hill View, Pune',
      isActive: true,
    },
    {
      name: 'Meera Deshmukh',
      email: 'meera.d@example.com',
      phone: '+91 98111 65432',
      city: 'New Delhi',
      address: '21 Vasant Vihar Enclave, New Delhi',
      isActive: true,
    },
    {
      name: 'Siddharth Joshi',
      email: 'siddharth.j@example.com',
      phone: '+91 99090 33412',
      city: 'Ahmedabad',
      address: '19 Satellite Park, Ahmedabad',
      isActive: false,
    },
  ];

  const customers = [];
  for (const c of customerSeed) {
    customers.push(
      await UserModel.create({
        ...c,
        password: DEMO_PASSWORD,
        role: 'customer',
      })
    );
  }

  // 3. Seed 5 Customer Vehicles
  const vehicleSeed = [
    { ownerId: customers[0].id, brand: 'Hyundai', model: 'Creta SX(O)', registrationNumber: 'MH-02-FQ-4821', vehicleType: 'SUV', fuelType: 'Diesel', transmission: 'Automatic', seatingCapacity: 5, color: 'Abyss Black' },
    { ownerId: customers[0].id, brand: 'Honda', model: 'City ZX', registrationNumber: 'MH-02-DX-9104', vehicleType: 'Sedan', fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 5, color: 'Platinum White' },
    { ownerId: customers[1].id, brand: 'Toyota', model: 'Innova Hycross', registrationNumber: 'KA-03-MN-7732', vehicleType: 'MPV', fuelType: 'Hybrid', transmission: 'Automatic', seatingCapacity: 7, color: 'Silver Metallic' },
    { ownerId: customers[2].id, brand: 'Tata', model: 'Nexon EV Max', registrationNumber: 'MH-12-TR-3099', vehicleType: 'SUV', fuelType: 'Electric', transmission: 'Automatic', seatingCapacity: 5, color: 'Intensi Teal' },
    { ownerId: customers[3].id, brand: 'Maruti Suzuki', model: 'Baleno Alpha', registrationNumber: 'DL-3C-AW-5518', vehicleType: 'Hatchback', fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 5, color: 'Nexa Blue' },
  ];

  const vehicles = [];
  for (const v of vehicleSeed) {
    vehicles.push(await VehicleModel.create(v));
  }

  // 4. Seed 10 Drivers (7 approved, 2 pending, 1 rejected)
  const driverSeedData = [
    {
      name: 'Rajesh Verma', email: 'driver@drivemate.com', phone: '+91 98214 50112', city: 'Mumbai',
      experience: 9, licenseNumber: 'MH02-20160048219',
      description: 'Defensive driving specialist with 9+ years piloting luxury sedans and family SUVs across Mumbai–Pune Expressway.',
      dailyRate: 1450, tripBaseRate: 950, verificationStatus: 'approved', availabilityStatus: 'available',
      blockedDates: ['2026-12-25'], totalTrips: 148, specialties: ['Outstation & Highway', 'Luxury Sedans', 'Night Driving'],
    },
    {
      name: 'Suresh Menon', email: 'suresh.menon@drivemate.com', phone: '+91 98455 71203', city: 'Bengaluru',
      experience: 11, licenseNumber: 'KA03-20140091234',
      description: 'Former corporate chauffeur trained in executive etiquette, airport transfers, and smooth ghat-road driving.',
      dailyRate: 1650, tripBaseRate: 1100, verificationStatus: 'approved', availabilityStatus: 'available',
      blockedDates: ['2026-12-27'], totalTrips: 212, specialties: ['Executive Chauffeur', 'Electric Vehicles', 'Airport Transfers'],
    },
    {
      name: 'Imran Khan', email: 'imran.khan@drivemate.com', phone: '+91 98102 33490', city: 'New Delhi',
      experience: 7, licenseNumber: 'DL03-20180077412',
      description: 'Punctual NCR and Golden Triangle highway expert fluent with automatic SUVs and ADAS-equipped vehicles.',
      dailyRate: 1350, tripBaseRate: 900, verificationStatus: 'approved', availabilityStatus: 'available',
      blockedDates: [], totalTrips: 96, specialties: ['Family Outstation', 'NCR Commutes', 'ADAS Vehicles'],
    },
    {
      name: 'Prakash Sawant', email: 'prakash.sawant@drivemate.com', phone: '+91 97681 20944', city: 'Pune',
      experience: 14, licenseNumber: 'MH12-20110055320',
      description: 'Senior highway & ghat specialist with 14 years spotless driving record.',
      dailyRate: 1550, tripBaseRate: 1000, verificationStatus: 'approved', availabilityStatus: 'available',
      blockedDates: ['2026-12-24'], totalTrips: 265, specialties: ['Senior Citizen Care', 'Ghat & Hill Driving', 'MPVs'],
    },
    {
      name: 'Arjun Reddy', email: 'arjun.reddy@drivemate.com', phone: '+91 99490 88211', city: 'Hyderabad',
      experience: 6, licenseNumber: 'TS09-20190031904',
      description: 'Calm, tech-savvy driver experienced with hybrid and electric crossovers.',
      dailyRate: 1250, tripBaseRate: 820, verificationStatus: 'approved', availabilityStatus: 'available',
      blockedDates: [], totalTrips: 74, specialties: ['EV & Hybrid Cars', 'City Hourly', 'Airport Pickups'],
    },
    {
      name: 'Deepak Negi', email: 'deepak.negi@drivemate.com', phone: '+91 98732 41908', city: 'Mumbai',
      experience: 8, licenseNumber: 'MH01-20170088123',
      description: 'Reliable full-day and night-shift driver based in South Mumbai.',
      dailyRate: 1500, tripBaseRate: 980, verificationStatus: 'approved', availabilityStatus: 'busy',
      blockedDates: ['2026-12-20'], totalTrips: 119, specialties: ['Luxury Sedans', 'Late Night Safe Drop', 'Corporate Events'],
    },
    {
      name: 'Harpreet Singh', email: 'harpreet.s@drivemate.com', phone: '+91 98140 55321', city: 'New Delhi',
      experience: 12, licenseNumber: 'PB02-20130099114',
      description: 'Long-haul northern India highway veteran covering Delhi–Shimla and Jaipur routes.',
      dailyRate: 1600, tripBaseRate: 1050, verificationStatus: 'approved', availabilityStatus: 'available',
      blockedDates: [], totalTrips: 187, specialties: ['Hill Stations', 'Long Highway', '7-Seater SUVs'],
    },
    {
      name: 'Nikhil Patil', email: 'nikhil.patil@drivemate.com', phone: '+91 98230 14785', city: 'Mumbai',
      experience: 4, licenseNumber: 'MH04-20210064321',
      description: 'Experienced hatchback and sedan driver awaiting document approval.',
      dailyRate: 1100, tripBaseRate: 720, verificationStatus: 'pending', availabilityStatus: 'available',
      blockedDates: [], totalTrips: 0, specialties: ['City Driving', 'Airport Transfers'],
    },
    {
      name: 'Farhan Sheikh', email: 'farhan.s@drivemate.com', phone: '+91 99876 54310', city: 'Bengaluru',
      experience: 6, licenseNumber: 'KA01-20190051290',
      description: 'Skilled in automatic sedans and cross-city airport commutes.',
      dailyRate: 1300, tripBaseRate: 880, verificationStatus: 'pending', availabilityStatus: 'available',
      blockedDates: [], totalTrips: 0, specialties: ['Airport Rides', 'Automatic Sedans'],
    },
    {
      name: 'Ramesh Yadav', email: 'ramesh.y@drivemate.com', phone: '+91 97555 21890', city: 'Mumbai',
      experience: 3, licenseNumber: 'MH43-20220019283',
      description: 'Part-time city driver available for evening personal vehicle trips.',
      dailyRate: 1050, tripBaseRate: 700, verificationStatus: 'rejected',
      rejectionReason: 'Uploaded driving licence image was blurry and expired. Please upload a renewed, clear copy.',
      availabilityStatus: 'on_leave', blockedDates: [], totalTrips: 0, specialties: ['Local City'],
    },
  ];

  const driverProfiles = [];
  for (const d of driverSeedData) {
    const user = await UserModel.create({
      name: d.name,
      email: d.email,
      phone: d.phone,
      password: DEMO_PASSWORD,
      role: 'driver',
      city: d.city,
    });

    const docStatus =
      d.verificationStatus === 'approved'
        ? 'approved'
        : d.verificationStatus === 'rejected'
        ? 'rejected'
        : 'submitted';

    const profile = await DriverModel.create({
      userId: user.id,
      experience: d.experience,
      licenseNumber: d.licenseNumber,
      city: d.city,
      serviceAreas: [d.city],
      description: d.description,
      dailyRate: d.dailyRate,
      tripBaseRate: d.tripBaseRate,
      hourlyRate: Math.round(d.dailyRate / 8),
      verificationStatus: d.verificationStatus,
      rejectionReason: d.rejectionReason || '',
      availabilityStatus: d.availabilityStatus,
      blockedDates: d.blockedDates,
      totalTrips: d.totalTrips,
      specialties: d.specialties,
      licenseDocument: {
        status: docStatus,
        fileName: `${d.name.toLowerCase().replace(/\s+/g, '_')}_dl.pdf`,
        uploadedAt: new Date(),
        rejectionReason: d.verificationStatus === 'rejected' ? d.rejectionReason : '',
      },
      identityDocument: {
        status: d.verificationStatus === 'rejected' ? 'approved' : docStatus,
        fileName: `${d.name.toLowerCase().replace(/\s+/g, '_')}_id.pdf`,
        uploadedAt: new Date(),
      },
    });

    driverProfiles.push({ user, profile });
  }

  // 5. Seed 15 Sample Bookings (10 completed, 2 confirmed, 2 pending, 1 cancelled)
  const bookingDefs = [
    { code: 'BK-1001', cust: 0, drv: 0, veh: 0, from: 'Bandra West, Mumbai', to: 'Mahabaleshwar', date: '2026-10-12', time: '06:30', slot: 'Morning (6 AM - 12 PM)', type: 'outstation', days: 3, fare: 4800, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1002', cust: 0, drv: 0, veh: 1, from: 'Bandra West, Mumbai', to: 'Nashik Sula', date: '2026-10-25', time: '08:00', slot: 'Morning (6 AM - 12 PM)', type: 'round-trip', days: 1, fare: 1380, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1003', cust: 0, drv: 5, veh: 1, from: 'Nariman Point, Mumbai', to: 'Mumbai T2 Airport', date: '2026-11-04', time: '20:30', slot: 'Evening (6 PM - 11 PM)', type: 'one-way', days: 1, fare: 980, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1004', cust: 1, drv: 1, veh: 2, from: 'Indiranagar, Bengaluru', to: 'Mysuru Palace', date: '2026-11-10', time: '07:00', slot: 'Morning (6 AM - 12 PM)', type: 'round-trip', days: 1, fare: 1595, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1005', cust: 2, drv: 3, veh: 3, from: 'Kothrud, Pune', to: 'Lavasa Valley', date: '2026-11-18', time: '09:30', slot: 'Morning (6 AM - 12 PM)', type: 'round-trip', days: 1, fare: 1450, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1006', cust: 3, drv: 2, veh: 4, from: 'Vasant Vihar, New Delhi', to: 'Jaipur Pink City', date: '2026-11-22', time: '07:00', slot: 'Morning (6 AM - 12 PM)', type: 'outstation', days: 2, fare: 3150, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1007', cust: 3, drv: 6, veh: 4, from: 'Vasant Vihar, New Delhi', to: 'Gurugram CyberHub', date: '2026-11-29', time: '17:00', slot: 'Afternoon (12 PM - 6 PM)', type: 'local', days: 1, fare: 1600, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1008', cust: 1, drv: 4, veh: 2, from: 'Whitefield, Bengaluru', to: 'Nandi Hills', date: '2026-12-03', time: '06:00', slot: 'Morning (6 AM - 12 PM)', type: 'round-trip', days: 1, fare: 1189, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1009', cust: 2, drv: 0, veh: 3, from: 'Kothrud, Pune', to: 'Mumbai BKC', date: '2026-12-08', time: '08:00', slot: 'Morning (6 AM - 12 PM)', type: 'one-way', days: 1, fare: 950, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1010', cust: 0, drv: 3, veh: 0, from: 'Powai, Mumbai', to: 'Alibaug Mandwa', date: '2026-12-12', time: '07:30', slot: 'Morning (6 AM - 12 PM)', type: 'outstation', days: 2, fare: 3550, status: 'completed', pay: 'paid', reviewed: true },
    { code: 'BK-1011', cust: 0, drv: 0, veh: 0, from: 'Bandra West, Mumbai', to: 'Lonavala Hill Station', date: '2026-12-26', time: '08:00', slot: 'Morning (6 AM - 12 PM)', type: 'outstation', days: 2, fare: 3350, status: 'confirmed', pay: 'paid', reviewed: false },
    { code: 'BK-1012', cust: 1, drv: 1, veh: 2, from: 'Indiranagar, Bengaluru', to: 'Coorg Madikeri', date: '2026-12-23', time: '06:00', slot: 'Morning (6 AM - 12 PM)', type: 'outstation', days: 3, fare: 5400, status: 'confirmed', pay: 'paid', reviewed: false },
    { code: 'BK-1013', cust: 0, drv: 3, veh: 1, from: 'Bandra West, Mumbai', to: 'Pune Koregaon Park', date: '2026-12-28', time: '07:30', slot: 'Morning (6 AM - 12 PM)', type: 'round-trip', days: 1, fare: 1450, status: 'pending', pay: 'pending', reviewed: false },
    { code: 'BK-1014', cust: 2, drv: 0, veh: 3, from: 'Hinjewadi, Pune', to: 'Shirdi', date: '2026-12-29', time: '06:30', slot: 'Morning (6 AM - 12 PM)', type: 'round-trip', days: 1, fare: 1380, status: 'pending', pay: 'pending', reviewed: false },
    { code: 'BK-1015', cust: 0, drv: 5, veh: 1, from: 'Andheri West, Mumbai', to: 'Thane Viviana Mall', date: '2026-12-15', time: '14:00', slot: 'Afternoon (12 PM - 6 PM)', type: 'local', days: 1, fare: 1500, status: 'cancelled', pay: 'refunded', reviewed: false },
  ];

  const bookings = [];
  for (const b of bookingDefs) {
    bookings.push(
      await BookingModel.create({
        bookingCode: b.code,
        customerId: customers[b.cust].id,
        driverId: driverProfiles[b.drv].user.id,
        driverProfileId: driverProfiles[b.drv].profile.id,
        vehicleId: vehicles[b.veh].id,
        pickupLocation: b.from,
        destination: b.to,
        travelDate: b.date,
        pickupTime: b.time,
        timeSlot: b.slot,
        tripType: b.type,
        estimatedDuration: b.days,
        fare: b.fare,
        fareBreakdown: {
          baseRate: b.fare,
          tripTypeMultiplier: 1,
          durationDays: b.days,
          outstationAllowance: b.type === 'outstation' ? 450 : 0,
          platformFee: 0,
          totalFare: b.fare,
        },
        bookingStatus: b.status,
        paymentStatus: b.pay,
        isReviewed: b.reviewed,
      })
    );
  }

  // 6. Seed Payments (matching all 15 bookings + 1 simulated failed attempt)
  for (let i = 0; i < bookings.length; i++) {
    const b = bookings[i];
    await PaymentModel.create({
      bookingId: b.id,
      customerId: b.customer.id || b.customer,
      driverId: b.driver.id || b.driver,
      amount: b.fare,
      paymentMethod: b.paymentStatus === 'pending' ? 'Pending' : 'UPI',
      transactionId: `PAY-${5001 + i}`,
      paymentStatus: b.paymentStatus,
      paymentDate: new Date(),
    });
  }

  await PaymentModel.create({
    bookingId: bookings[10].id,
    customerId: bookings[10].customer.id || bookings[10].customer,
    driverId: bookings[10].driver.id || bookings[10].driver,
    amount: bookings[10].fare,
    paymentMethod: 'Credit Card',
    transactionId: 'PAY-5099-FAIL',
    paymentStatus: 'failed',
    paymentDate: new Date(Date.now() - 86400000),
  });

  // 7. Seed 10 Sample Reviews (one per completed booking)
  const reviewComments = [
    'Rajesh drove our Creta through Mahabaleshwar ghats effortlessly. Extremely polite and punctual.',
    'Smooth Nashik vineyard trip! Handled highway overtaking safely.',
    'Dropped us at T2 right on time and parked our Honda City safely back home.',
    'Suresh was courteous and drove our Innova Hycross smoothly all day.',
    'Prakash handled our Tata Nexon EV on steep Lavasa curves like a pro.',
    'Imran maintained steady highway discipline on our Jaipur getaway.',
    'Harpreet navigated CyberHub evening rush hour without stress.',
    'Arjun arrived before dawn and handled Nandi Hills hairpins safely.',
    'Expressway commute in our EV was quiet and punctual.',
    'Great 2-day Alibaug family trip with senior citizens on board.',
  ];
  const reviewRatings = [5, 5, 5, 5, 5, 5, 5, 4, 5, 5];

  for (let i = 0; i < 10; i++) {
    const b = bookings[i];
    await ReviewModel.create({
      customerId: b.customer.id || b.customer,
      driverId: b.driver.id || b.driver,
      bookingId: b.id,
      rating: reviewRatings[i],
      comment: reviewComments[i],
    });
  }

  for (const dp of driverProfiles) {
    const res = await ReviewModel.recalculateDriverRating(dp.user.id);
    if (res.totalReviews === 0 && dp.profile.verificationStatus === 'approved') {
      await DriverModel.updateById(dp.profile.id, { averageRating: 4.7 });
    }
  }

  // 8. Seed Sample Notifications
  await NotificationModel.create({
    recipientId: customers[0].id,
    title: 'Booking Confirmed',
    message: 'Rajesh Verma accepted your outstation trip BK-1011 to Lonavala.',
    type: 'booking',
    isRead: false,
  });
  await NotificationModel.create({
    recipientId: customers[0].id,
    title: 'Payment Receipt Ready',
    message: 'Simulated payment PAY-5011 for booking BK-1011 marked Paid.',
    type: 'payment',
    isRead: true,
  });
  await NotificationModel.create({
    recipientId: driverProfiles[0].user.id,
    title: 'New Booking Request',
    message: 'Rohan Kulkarni requested a Round Trip (BK-1014) to Shirdi on 2026-12-29.',
    type: 'booking',
    isRead: false,
  });
  await NotificationModel.create({
    recipientId: driverProfiles[0].user.id,
    title: 'New 5-Star Customer Review',
    message: 'Aarav Sharma rated your trip BK-1001 5/5 stars.',
    type: 'review',
    isRead: true,
  });
  await NotificationModel.create({
    recipientId: admin.id,
    title: '2 Drivers Awaiting Verification',
    message: 'Nikhil Patil and Farhan Sheikh have submitted documents for approval.',
    type: 'verification',
    isRead: false,
  });

  // 9. Seed Sample Complaints
  await ComplaintModel.create({
    complaintCode: 'CMP-301',
    customerId: customers[1].id,
    bookingId: bookings[11].id,
    category: 'Scheduling',
    priority: 'Medium',
    subject: 'Early morning pickup confirmation check',
    description: 'Requested driver to confirm arrival 15 minutes early for Coorg family trip.',
    status: 'open',
  });
  await ComplaintModel.create({
    complaintCode: 'CMP-302',
    customerId: customers[0].id,
    bookingId: bookings[14].id,
    category: 'Billing & Refunds',
    priority: 'Low',
    subject: 'Refund confirmation for cancelled local trip',
    description: 'Confirming refund entry PAY-5015 after cancelling BK-1015.',
    status: 'resolved',
    adminResponse: 'Verified simulated refund PAY-5015 is marked refunded.',
    resolvedAt: new Date(),
  });

  console.log('DriveMate MySQL (drivemate_db) seed completed successfully!');
  console.log('Counts -> Admin: 1 | Customers: 5 | Drivers: 10 | Vehicles: 5 | Bookings: 15 | Reviews: 10');
  console.log('Demo Accounts (password: password123):');
  console.log('  Customer : customer@drivemate.com');
  console.log('  Driver   : driver@drivemate.com');
  console.log('  Admin    : admin@drivemate.com');

  if (closeConnection) {
    await closePool();
  }
}

if (require.main === module) {
  seedDatabase({ closeConnection: true }).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
