const BaseModel = require('./base');

class Refund extends BaseModel {
  constructor() {
    super('refunds');
  }

  async findByReturn(returnRequestId) {
    const [rows] = await this.pool.query('SELECT * FROM refunds WHERE return_request_id = ?', [returnRequestId]);
    return rows[0] || null;
  }

  async findByOrder(orderId) {
    const [rows] = await this.pool.query('SELECT * FROM refunds WHERE order_id = ?', [orderId]);
    return rows;
  }

  async findByCustomer(customerId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM refunds WHERE customer_id = ?';
    const params = [customerId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByStatus(status, { limit, offset } = {}) {
    let sql = 'SELECT * FROM refunds WHERE status = ?';
    const params = [status];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async processRefund(id, data) {
    return this.update(id, {
      status: 'processed',
      processed_at: new Date(),
      ...data
    });
  }

  async cancelRefund(id) {
    return this.update(id, { status: 'cancelled', cancelled_at: new Date() });
  }
}

module.exports = new Refund();
