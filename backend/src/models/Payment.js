const BaseModel = require('./base');

class Payment extends BaseModel {
  constructor() {
    super('payments');
  }

  async findByOrder(orderId) {
    const [rows] = await this.pool.query('SELECT * FROM payments WHERE order_id = ?', [orderId]);
    return rows;
  }

  async findByUser(userId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM payments WHERE user_id = ?';
    const params = [userId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByClient(clientId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM payments WHERE client_id = ? ORDER BY created_at DESC';
    const params = [clientId];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByGatewayPaymentId(gatewayPaymentId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM payments WHERE gatewayPaymentId = ? LIMIT 1', [gatewayPaymentId]
    );
    return rows[0] || null;
  }

  async getStats(clientId, startDate, endDate) {
    let sql = "SELECT status, COUNT(*) as count, SUM(amount) as totalAmount FROM payments WHERE client_id = ?";
    const params = [clientId];
    if (startDate) { sql += ' AND created_at >= ?'; params.push(startDate); }
    if (endDate) { sql += ' AND created_at <= ?'; params.push(endDate); }
    sql += ' GROUP BY status';
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new Payment();
