const { query } = require('../config/db');
const { mapBookingRow } = require('../utils/mappers');

const JOIN_SELECT = `
  SELECT b.*,
    c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
    d.name AS driver_name, d.email AS driver_email, d.phone AS driver_phone, d.city AS driver_city, d.profile_image AS driver_profile_image,
    v.brand AS vehicle_brand, v.model AS vehicle_model, v.registration_number AS vehicle_registration_number,
    v.vehicle_type AS vehicle_type, v.fuel_type AS vehicle_fuel_type, v.transmission AS vehicle_transmission
  FROM bookings b
  INNER JOIN users c ON b.customer_id = c.id
  INNER JOIN users d ON b.driver_id = d.id
  INNER JOIN vehicles v ON b.vehicle_id = v.id
`;

async function findById(id) {
  const rows = await query(`${JOIN_SELECT} WHERE b.id = ? LIMIT 1`, [Number(id)]);
  return mapBookingRow(rows[0]);
}

async function findByIdOrCode(identifier) {
  const num = Number(identifier);
  const rows = await query(
    `${JOIN_SELECT} WHERE ${!Number.isNaN(num) ? 'b.id = ? OR ' : ''}b.booking_code = ? LIMIT 1`,
    !Number.isNaN(num) ? [num, String(identifier)] : [String(identifier)]
  );
  return mapBookingRow(rows[0]);
}

async function findConflictingBookings({ driverId, travelDate, timeSlot, excludeBookingId = null }) {
  const where = [
    'driver_id = ?',
    'travel_date = ?',
    'time_slot = ?',
    "booking_status IN ('confirmed', 'started')",
  ];
  const params = [Number(driverId), travelDate, timeSlot];

  if (excludeBookingId) {
    where.push('id != ?');
    params.push(Number(excludeBookingId));
  }

  const rows = await query(`SELECT id, booking_code FROM bookings WHERE ${where.join(' AND ')}`, params);
  return rows;
}

async function findActiveSlotsForDate(travelDate, timeSlot) {
  const rows = await query(
    `SELECT DISTINCT driver_id FROM bookings WHERE travel_date = ? AND time_slot = ? AND booking_status IN ('confirmed', 'started')`,
    [travelDate, timeSlot]
  );
  return new Set(rows.map((r) => String(r.driver_id)));
}

async function create({
  bookingCode,
  customerId,
  driverId,
  driverProfileId,
  vehicleId,
  pickupLocation,
  destination,
  travelDate,
  pickupTime,
  timeSlot,
  tripType,
  estimatedDuration = 1,
  distance = 50,
  specialInstructions = '',
  fare,
  fareBreakdown = {},
  bookingStatus = 'pending',
  paymentStatus = 'pending',
  isReviewed = false,
}) {
  const result = await query(
    `INSERT INTO bookings (
      booking_code, customer_id, driver_id, driver_profile_id, vehicle_id,
      pickup_location, destination, travel_date, pickup_time, time_slot,
      trip_type, estimated_duration, distance, special_instructions,
      fare, fare_breakdown, booking_status, payment_status, is_reviewed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      bookingCode,
      Number(customerId),
      Number(driverId),
      Number(driverProfileId),
      Number(vehicleId),
      pickupLocation,
      destination,
      travelDate,
      pickupTime,
      timeSlot,
      tripType,
      Number(estimatedDuration) || 1,
      Number(distance) || 50,
      specialInstructions,
      Number(fare),
      JSON.stringify(fareBreakdown),
      bookingStatus,
      paymentStatus,
      isReviewed ? 1 : 0,
    ]
  );

  return findById(result.insertId);
}

async function findAll({ customerId, driverId, status, search = '', page = 1, limit = 100 } = {}) {
  const where = [];
  const params = [];

  if (customerId) {
    where.push('b.customer_id = ?');
    params.push(Number(customerId));
  }
  if (driverId) {
    where.push('b.driver_id = ?');
    params.push(Number(driverId));
  }
  if (status && status !== 'all') {
    where.push('b.booking_status = ?');
    params.push(status.toLowerCase());
  }
  if (search.trim()) {
    const like = `%${search.trim()}%`;
    where.push(
      '(b.booking_code LIKE ? OR c.name LIKE ? OR d.name LIKE ? OR b.destination LIKE ? OR v.brand LIKE ? OR v.model LIKE ?)'
    );
    params.push(like, like, like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const countRows = await query(
    `SELECT COUNT(*) AS total FROM bookings b
     INNER JOIN users c ON b.customer_id = c.id
     INNER JOIN users d ON b.driver_id = d.id
     INNER JOIN vehicles v ON b.vehicle_id = v.id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const offset = (page - 1) * limit;
  const rows = await query(
    `${JOIN_SELECT} ${whereSql} ORDER BY b.created_at DESC LIMIT ${Number(limit)} OFFSET ${Number(
      offset
    )}`,
    params
  );

  return { bookings: rows.map(mapBookingRow), total };
}

async function updateById(id, updates) {
  const fields = [];
  const params = [];

  const map = {
    bookingStatus: 'booking_status',
    rejectionReason: 'rejection_reason',
    paymentStatus: 'payment_status',
  };

  for (const [key, col] of Object.entries(map)) {
    if (updates[key] !== undefined) {
      fields.push(`${col} = ?`);
      params.push(updates[key]);
    }
  }

  if (updates.isReviewed !== undefined) {
    fields.push('is_reviewed = ?');
    params.push(updates.isReviewed ? 1 : 0);
  }

  if (fields.length === 0) return findById(id);

  params.push(Number(id));
  await query(`UPDATE bookings SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

async function countByUser(userId) {
  const rows = await query(
    'SELECT COUNT(*) AS total FROM bookings WHERE customer_id = ? OR driver_id = ?',
    [Number(userId), Number(userId)]
  );
  return Number(rows[0]?.total || 0);
}

module.exports = {
  findById,
  findByIdOrCode,
  findConflictingBookings,
  findActiveSlotsForDate,
  create,
  findAll,
  updateById,
  countByUser,
};
