const BaseModel = require('./base');

class Notification extends BaseModel {
  constructor() {
    super('notifications');
  }

  async findByRecipient(recipientId, { limit, offset, isRead } = {}) {
    let sql = 'SELECT * FROM notifications WHERE recipient_id = ?';
    const params = [recipientId];
    if (isRead !== undefined) { sql += ' AND isRead = ?'; params.push(isRead); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async markAsRead(id) {
    await this.pool.query('UPDATE notifications SET isRead = TRUE, readAt = NOW() WHERE id = ?', [id]);
  }

  async markAllAsRead(recipientId) {
    await this.pool.query(
      'UPDATE notifications SET isRead = TRUE, readAt = NOW() WHERE recipient_id = ? AND isRead = FALSE',
      [recipientId]
    );
  }

  async getUnreadCount(recipientId) {
    const [rows] = await this.pool.query(
      'SELECT COUNT(*) as count FROM notifications WHERE recipient_id = ? AND isRead = FALSE',
      [recipientId]
    );
    return rows[0].count;
  }

  async create(data) {
    if (data.recipient_id === data.sender_id) return null;
    return super.create(data);
  }
}

module.exports = new Notification();
