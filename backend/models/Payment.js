const { query } = require('../config/db');
const { mapPaymentRow } = require('../utils/mappers');

const JOIN_SELECT = `
  SELECT p.*,
    b.booking_code AS booking_code, b.destination AS booking_destination, b.travel_date AS booking_travel_date, b.booking_status AS booking_status,
    c.name AS customer_name,
    d.name AS driver_name
  FROM payments p
  INNER JOIN bookings b ON p.booking_id = b.id
  INNER JOIN users c ON p.customer_id = c.id
  INNER JOIN users d ON p.driver_id = d.id
`;

async function findById(id) {
  const rows = await query(`${JOIN_SELECT} WHERE p.id = ? LIMIT 1`, [Number(id)]);
  return mapPaymentRow(rows[0]);
}

async function findLatestByBooking(bookingId) {
  const rows = await query(
    `${JOIN_SELECT} WHERE p.booking_id = ? ORDER BY p.payment_date DESC, p.id DESC LIMIT 1`,
    [Number(bookingId)]
  );
  return mapPaymentRow(rows[0]);
}

async function findPendingByBooking(bookingId) {
  const rows = await query(
    `${JOIN_SELECT} WHERE p.booking_id = ? AND p.payment_status = 'pending' LIMIT 1`,
    [Number(bookingId)]
  );
  return mapPaymentRow(rows[0]);
}

async function findAll({ customerId, driverId, page = 1, limit = 100 } = {}) {
  const where = [];
  const params = [];

  if (customerId) {
    where.push('p.customer_id = ?');
    params.push(Number(customerId));
  }
  if (driverId) {
    where.push('p.driver_id = ?');
    params.push(Number(driverId));
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const countRows = await query(`SELECT COUNT(*) AS total FROM payments p ${whereSql}`, params);
  const total = Number(countRows[0]?.total || 0);

  const offset = (page - 1) * limit;
  const rows = await query(
    `${JOIN_SELECT} ${whereSql} ORDER BY p.payment_date DESC, p.id DESC LIMIT ${Number(
      limit
    )} OFFSET ${Number(offset)}`,
    params
  );

  return { payments: rows.map(mapPaymentRow), total };
}

async function create({
  bookingId,
  customerId,
  driverId,
  amount,
  paymentMethod = 'Pending',
  transactionId,
  paymentStatus = 'pending',
  paymentDate = new Date(),
}) {
  const result = await query(
    `INSERT INTO payments (booking_id, customer_id, driver_id, amount, payment_method, transaction_id, payment_status, payment_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(bookingId),
      Number(customerId),
      Number(driverId),
      Number(amount),
      paymentMethod,
      transactionId,
      paymentStatus,
      paymentDate,
    ]
  );
  return findById(result.insertId);
}

async function updateById(id, { paymentStatus, paymentMethod, paymentDate }) {
  const fields = [];
  const params = [];
  if (paymentStatus !== undefined) {
    fields.push('payment_status = ?');
    params.push(paymentStatus);
  }
  if (paymentMethod !== undefined) {
    fields.push('payment_method = ?');
    params.push(paymentMethod);
  }
  if (paymentDate !== undefined) {
    fields.push('payment_date = ?');
    params.push(paymentDate);
  }
  if (fields.length === 0) return findById(id);

  params.push(Number(id));
  await query(`UPDATE payments SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

async function updateByBooking(bookingId, { paymentStatus, paymentMethod, paymentDate }) {
  const fields = [];
  const params = [];
  if (paymentStatus !== undefined) {
    fields.push('payment_status = ?');
    params.push(paymentStatus);
  }
  if (paymentMethod !== undefined) {
    fields.push('payment_method = ?');
    params.push(paymentMethod);
  }
  if (paymentDate !== undefined) {
    fields.push('payment_date = ?');
    params.push(paymentDate);
  }
  if (fields.length === 0) return;

  params.push(Number(bookingId));
  await query(`UPDATE payments SET ${fields.join(', ')} WHERE booking_id = ?`, params);
}

module.exports = {
  findById,
  findLatestByBooking,
  findPendingByBooking,
  findAll,
  create,
  updateById,
  updateByBooking,
};
