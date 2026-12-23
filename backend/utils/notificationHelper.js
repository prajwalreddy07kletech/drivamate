const { query } = require('../config/db');

async function createNotification({ recipient, title, message, type = 'system' }) {
  if (!recipient) return null;
  const result = await query(
    'INSERT INTO notifications (recipient_id, title, message, type, is_read) VALUES (?, ?, ?, ?, 0)',
    [Number(recipient), title, message, type]
  );
  return { id: result.insertId, recipient_id: Number(recipient), title, message, type, is_read: 0 };
}

module.exports = { createNotification };
