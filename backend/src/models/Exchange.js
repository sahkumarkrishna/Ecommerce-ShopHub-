const BaseModel = require('./base');

class Exchange extends BaseModel {
  constructor() {
    super('exchanges');
  }

  async findByReturn(returnRequestId) {
    const [rows] = await this.pool.query('SELECT * FROM exchanges WHERE return_request_id = ?', [returnRequestId]);
    return rows[0] || null;
  }

  async findByStatus(status, { limit, offset } = {}) {
    let sql = 'SELECT * FROM exchanges WHERE status = ?';
    const params = [status];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async approve(id) {
    return this.update(id, { status: 'approved', approved_at: new Date() });
  }

  async ship(id) {
    return this.update(id, { status: 'shipped', shipped_at: new Date() });
  }

  async deliver(id) {
    return this.update(id, { status: 'delivered', delivered_at: new Date() });
  }

  async cancel(id) {
    return this.update(id, { status: 'cancelled', cancelled_at: new Date() });
  }
}

module.exports = new Exchange();
