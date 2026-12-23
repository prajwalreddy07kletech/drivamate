const { query } = require('../config/db');

async function create({ name, email, subject, message }) {
  const result = await query(
    'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
    [name.trim(), String(email).trim().toLowerCase(), subject.trim(), message.trim()]
  );
  const rows = await query('SELECT * FROM contact_messages WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function findAll() {
  return query('SELECT * FROM contact_messages ORDER BY created_at DESC');
}

module.exports = {
  create,
  findAll,
};
