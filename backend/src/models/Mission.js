const BaseModel = require('./base');

class Mission extends BaseModel {
  constructor() {
    super('missions');
  }

  async findActive(type) {
    let sql = "SELECT * FROM missions WHERE isActive = TRUE";
    const params = [];
    if (type) { sql += ' AND type = ?'; params.push(type); }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByType(type) {
    const [rows] = await this.pool.query(
      'SELECT * FROM missions WHERE type = ? ORDER BY created_at DESC', [type]
    );
    return rows;
  }
}

module.exports = new Mission();
