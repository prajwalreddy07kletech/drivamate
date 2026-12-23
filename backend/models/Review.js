const { query } = require('../config/db');
const { mapReviewRow } = require('../utils/mappers');

const JOIN_SELECT = `
  SELECT r.*,
    c.name AS customer_name, c.profile_image AS customer_profile_image,
    d.name AS driver_name,
    b.booking_code AS booking_code, b.travel_date AS booking_travel_date
  FROM reviews r
  INNER JOIN users c ON r.customer_id = c.id
  INNER JOIN users d ON r.driver_id = d.id
  INNER JOIN bookings b ON r.booking_id = b.id
`;

async function findById(id) {
  const rows = await query(`${JOIN_SELECT} WHERE r.id = ? LIMIT 1`, [Number(id)]);
  return mapReviewRow(rows[0]);
}

async function findByBooking(bookingId) {
  const rows = await query('SELECT id FROM reviews WHERE booking_id = ? LIMIT 1', [
    Number(bookingId),
  ]);
  return rows[0] || null;
}

async function findByDriver(driverId) {
  const rows = await query(`${JOIN_SELECT} WHERE r.driver_id = ? ORDER BY r.created_at DESC`, [
    Number(driverId),
  ]);
  return rows.map(mapReviewRow);
}

async function findByCustomer(customerId) {
  const rows = await query(`${JOIN_SELECT} WHERE r.customer_id = ? ORDER BY r.created_at DESC`, [
    Number(customerId),
  ]);
  return rows.map(mapReviewRow);
}

async function create({ customerId, driverId, bookingId, rating, comment = '' }) {
  const result = await query(
    'INSERT INTO reviews (customer_id, driver_id, booking_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
    [Number(customerId), Number(driverId), Number(bookingId), Number(rating), comment.trim()]
  );
  return findById(result.insertId);
}

async function recalculateDriverRating(driverId) {
  const rows = await query(
    'SELECT COUNT(*) AS totalReviews, COALESCE(AVG(rating), 0) AS avgRating FROM reviews WHERE driver_id = ?',
    [Number(driverId)]
  );
  const totalReviews = Number(rows[0]?.totalReviews || 0);
  const avgRating = Number(Number(rows[0]?.avgRating || 0).toFixed(1));
  await query('UPDATE drivers SET average_rating = ?, total_reviews = ? WHERE user_id = ?', [
    avgRating,
    totalReviews,
    Number(driverId),
  ]);
  return { averageRating: avgRating, totalReviews };
}

module.exports = {
  findById,
  findByBooking,
  findByDriver,
  findByCustomer,
  create,
  recalculateDriverRating,
};
