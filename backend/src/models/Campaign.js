const BaseModel = require('./base');

class Campaign extends BaseModel {
  constructor() {
    super('campaigns');
  }

  async findByStatus(status, { limit, offset } = {}) {
    let sql = 'SELECT * FROM campaigns WHERE status = ?';
    const params = [status];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async updateStats(id, statField, increment = 1) {
    const field = `stats_${statField}`;
    await this.pool.query(`UPDATE campaigns SET ${field} = ${field} + ? WHERE id = ?`, [increment, id]);
  }
}

module.exports = new Campaign();
