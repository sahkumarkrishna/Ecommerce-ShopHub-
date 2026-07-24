const BaseModel = require('./base');

class IncentivePayout extends BaseModel {
  constructor() {
    super('incentive_payouts');
  }

  async findByUser(userId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM incentive_payouts WHERE user_id = ?';
    const params = [userId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByRule(ruleId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM incentive_payouts WHERE rule_id = ?';
    const params = [ruleId];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new IncentivePayout();
