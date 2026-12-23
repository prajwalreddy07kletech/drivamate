const bcrypt = require('bcrypt');
const { query } = require('../config/db');
const { mapUserRow } = require('../utils/mappers');

const SAFE_COLS =
  'id, name, email, phone, role, profile_image, city, address, preferences, is_active, created_at, updated_at';

async function findById(id, { includePassword = false } = {}) {
  const cols = includePassword ? '*' : SAFE_COLS;
  const rows = await query(`SELECT ${cols} FROM users WHERE id = ? LIMIT 1`, [Number(id)]);
  if (!rows[0]) return null;
  if (includePassword) {
    return { ...mapUserRow(rows[0]), password: rows[0].password };
  }
  return mapUserRow(rows[0]);
}

async function findByEmail(email, { includePassword = false } = {}) {
  const cols = includePassword ? '*' : SAFE_COLS;
  const rows = await query(`SELECT ${cols} FROM users WHERE email = ? LIMIT 1`, [
    String(email).trim().toLowerCase(),
  ]);
  if (!rows[0]) return null;
  if (includePassword) {
    return { ...mapUserRow(rows[0]), password: rows[0].password };
  }
  return mapUserRow(rows[0]);
}

async function create({ name, email, phone, password, role = 'customer', city = 'Mumbai', address = '', isActive = true }) {
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  const prefsJson = JSON.stringify({
    emailAlerts: true,
    smsAlerts: true,
    preferredTripType: 'outstation',
    emergencyContact: '',
  });

  const result = await query(
    `INSERT INTO users (name, email, phone, password, role, city, address, preferences, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      name.trim(),
      String(email).trim().toLowerCase(),
      phone.trim(),
      hashedPassword,
      role,
      (city || 'Mumbai').trim(),
      address || '',
      prefsJson,
      isActive ? 1 : 0,
    ]
  );

  return findById(result.insertId);
}

async function comparePassword(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}

async function updateById(id, updates) {
  const fields = [];
  const params = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    params.push(updates.name.trim());
  }
  if (updates.phone !== undefined) {
    fields.push('phone = ?');
    params.push(updates.phone.trim());
  }
  if (updates.city !== undefined) {
    fields.push('city = ?');
    params.push(updates.city.trim());
  }
  if (updates.address !== undefined) {
    fields.push('address = ?');
    params.push(updates.address.trim());
  }
  if (updates.profileImage !== undefined) {
    fields.push('profile_image = ?');
    params.push(updates.profileImage);
  }
  if (updates.preferences !== undefined) {
    fields.push('preferences = ?');
    params.push(JSON.stringify(updates.preferences));
  }
  if (updates.isActive !== undefined) {
    fields.push('is_active = ?');
    params.push(updates.isActive ? 1 : 0);
  }
  if (updates.password !== undefined) {
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(updates.password, salt);
    fields.push('password = ?');
    params.push(hashed);
  }

  if (fields.length === 0) return findById(id);

  params.push(Number(id));
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

async function findByRole(role, { search = '', page = 1, limit = 100 } = {}) {
  const where = ['role = ?'];
  const params = [role];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    where.push('(name LIKE ? OR email LIKE ? OR city LIKE ? OR phone LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereSql = where.join(' AND ');
  const countRows = await query(`SELECT COUNT(*) AS total FROM users WHERE ${whereSql}`, params);
  const total = Number(countRows[0]?.total || 0);

  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT ${SAFE_COLS} FROM users WHERE ${whereSql} ORDER BY created_at DESC LIMIT ${Number(
      limit
    )} OFFSET ${Number(offset)}`,
    params
  );

  return { users: rows.map(mapUserRow), total };
}

async function findActiveAdmins() {
  const rows = await query(
    `SELECT ${SAFE_COLS} FROM users WHERE role = 'admin' AND is_active = 1`
  );
  return rows.map(mapUserRow);
}

async function deleteById(id) {
  await query('DELETE FROM users WHERE id = ?', [Number(id)]);
}

module.exports = {
  findById,
  findByEmail,
  create,
  comparePassword,
  updateById,
  findByRole,
  findActiveAdmins,
  deleteById,
};
