const { query } = require('../config/db');
const { mapComplaintRow } = require('../utils/mappers');

const JOIN_SELECT = `
  SELECT cmp.*,
    u.name AS customer_name, u.email AS customer_email,
    b.booking_code AS booking_code
  FROM complaints cmp
  INNER JOIN users u ON cmp.customer_id = u.id
  LEFT JOIN bookings b ON cmp.booking_id = b.id
`;

async function findById(id) {
  const rows = await query(`${JOIN_SELECT} WHERE cmp.id = ? LIMIT 1`, [Number(id)]);
  return mapComplaintRow(rows[0]);
}

async function findAll({ page = 1, limit = 100 } = {}) {
  const countRows = await query('SELECT COUNT(*) AS total FROM complaints');
  const total = Number(countRows[0]?.total || 0);

  const offset = (page - 1) * limit;
  const rows = await query(
    `${JOIN_SELECT} ORDER BY cmp.created_at DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`
  );
  return { complaints: rows.map(mapComplaintRow), total };
}

async function create({
  complaintCode,
  customerId,
  bookingId = null,
  category = 'Service',
  priority = 'Medium',
  subject,
  description,
  status = 'open',
  adminResponse = '',
  resolvedAt = null,
}) {
  const result = await query(
    `INSERT INTO complaints (complaint_code, customer_id, booking_id, category, priority, subject, description, status, admin_response, resolved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      complaintCode,
      Number(customerId),
      bookingId ? Number(bookingId) : null,
      category,
      priority,
      subject.trim(),
      description.trim(),
      status,
      adminResponse,
      resolvedAt,
    ]
  );
  return findById(result.insertId);
}

async function updateById(id, { status, adminResponse, resolvedAt }) {
  const fields = [];
  const params = [];

  if (status !== undefined) {
    fields.push('status = ?');
    params.push(status);
  }
  if (adminResponse !== undefined) {
    fields.push('admin_response = ?');
    params.push(adminResponse);
  }
  if (resolvedAt !== undefined) {
    fields.push('resolved_at = ?');
    params.push(resolvedAt);
  }

  if (fields.length === 0) return findById(id);

  params.push(Number(id));
  await query(`UPDATE complaints SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

module.exports = {
  findById,
  findAll,
  create,
  updateById,
};
