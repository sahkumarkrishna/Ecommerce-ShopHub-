const BaseModel = require('./base');

class WithdrawalRequest extends BaseModel {
  constructor() {
    super('withdrawal_requests');
  }

  async findByUser(userId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM withdrawal_requests WHERE user_id = ?';
    const params = [userId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByStatus(status, { limit, offset } = {}) {
    let sql = 'SELECT * FROM withdrawal_requests WHERE status = ?';
    const params = [status];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new WithdrawalRequest();
