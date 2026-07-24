const BaseModel = require('./base');

class SupportTicket extends BaseModel {
  constructor() {
    super('support_tickets');
  }

  async generateTicketNumber() {
    const date = new Date();
    const prefix = `TKT${date.getFullYear().toString().slice(-2)}${(date.getMonth() + 1).toString().padStart(2, '0')}`;
    const [rows] = await this.pool.query(
      "SELECT ticketNumber FROM support_tickets WHERE ticketNumber LIKE ? ORDER BY ticketNumber DESC LIMIT 1",
      [`${prefix}%`]
    );
    let seq = 1;
    if (rows.length) {
      const lastSeq = parseInt(rows[0].ticketNumber.slice(-4), 10);
      if (!isNaN(lastSeq)) seq = lastSeq + 1;
    }
    return `${prefix}${seq.toString().padStart(4, '0')}`;
  }

  async findByUser(userId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM support_tickets WHERE user_id = ?';
    const params = [userId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByAssigned(assignedToId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM support_tickets WHERE assignedTo_id = ?';
    const params = [assignedToId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getMessages(ticketId) {
    const [rows] = await this.pool.query(
      'SELECT stm.*, u.name as senderName FROM support_ticket_messages stm JOIN users u ON stm.sender_id = u.id WHERE stm.ticket_id = ? ORDER BY stm.created_at ASC',
      [ticketId]
    );
    return rows;
  }

  async addMessage(ticketId, senderId, content, isInternal = false, attachments = []) {
    const [result] = await this.pool.query(
      'INSERT INTO support_ticket_messages (ticket_id, sender_id, content, isInternal, attachments) VALUES (?, ?, ?, ?, ?)',
      [ticketId, senderId, content, isInternal, JSON.stringify(attachments)]
    );
    return { id: result.insertId };
  }

  async findByCategory(category, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM support_tickets WHERE category = ?';
    const params = [category];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new SupportTicket();
