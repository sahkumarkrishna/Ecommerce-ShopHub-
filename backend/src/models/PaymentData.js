const BaseModel = require('./base');

class PaymentData extends BaseModel {
  constructor() {
    super('payment_data');
  }

  async findByOwner(ownerId, { limit, offset, orderBy, status } = {}) {
    let sql = 'SELECT * FROM payment_data WHERE owner_id = ?';
    const params = [ownerId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ` ORDER BY ${orderBy || 'created_at DESC'}`;
    if (limit) { sql += ` LIMIT ${parseInt(limit)}`; }
    if (offset) { sql += ` OFFSET ${parseInt(offset)}`; }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async countByOwner(ownerId, status) {
    let sql = 'SELECT COUNT(*) as count FROM payment_data WHERE owner_id = ?';
    const params = [ownerId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    const [rows] = await this.pool.query(sql, params);
    return rows[0].count;
  }

  async search(ownerId, query, { limit, offset } = {}) {
    let sql = 'SELECT * FROM payment_data WHERE owner_id = ? AND MATCH(name, brand, category) AGAINST(? IN BOOLEAN MODE)';
    const params = [ownerId, query];
    if (limit) { sql += ` LIMIT ${parseInt(limit)}`; }
    if (offset) { sql += ` OFFSET ${parseInt(offset)}`; }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new PaymentData();
