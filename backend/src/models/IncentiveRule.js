const BaseModel = require('./base');

class IncentiveRule extends BaseModel {
  constructor() {
    super('incentive_rules');
  }

  async findActive() {
    const [rows] = await this.pool.query(
      "SELECT * FROM incentive_rules WHERE status = 'active' ORDER BY created_at DESC"
    );
    return rows;
  }

  async findByType(type, { limit, offset } = {}) {
    let sql = 'SELECT * FROM incentive_rules WHERE type = ?';
    const params = [type];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new IncentiveRule();
