const { query } = require('../config/db');
const { mapNotificationRow } = require('../utils/mappers');

async function findById(id) {
  const rows = await query('SELECT * FROM notifications WHERE id = ? LIMIT 1', [Number(id)]);
  return mapNotificationRow(rows[0]);
}

async function findByRecipient(recipientId, { page = 1, limit = 100 } = {}) {
  const countRows = await query(
    'SELECT COUNT(*) AS total FROM notifications WHERE recipient_id = ?',
    [Number(recipientId)]
  );
  const total = Number(countRows[0]?.total || 0);

  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT * FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC, id DESC LIMIT ${Number(
      limit
    )} OFFSET ${Number(offset)}`,
    [Number(recipientId)]
  );
  return { notifications: rows.map(mapNotificationRow), total };
}

async function create({ recipientId, title, message, type = 'system', isRead = false }) {
  const result = await query(
    'INSERT INTO notifications (recipient_id, title, message, type, is_read) VALUES (?, ?, ?, ?, ?)',
    [Number(recipientId), title, message, type, isRead ? 1 : 0]
  );
  return findById(result.insertId);
}

async function markAsRead(id) {
  await query('UPDATE notifications SET is_read = 1 WHERE id = ?', [Number(id)]);
  return findById(id);
}

async function markAllAsRead(recipientId) {
  await query('UPDATE notifications SET is_read = 1 WHERE recipient_id = ? AND is_read = 0', [
    Number(recipientId),
  ]);
}

module.exports = {
  findById,
  findByRecipient,
  create,
  markAsRead,
  markAllAsRead,
};
