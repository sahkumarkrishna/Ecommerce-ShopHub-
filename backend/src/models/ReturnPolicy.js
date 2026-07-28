const BaseModel = require('./base');

class ReturnPolicy extends BaseModel {
  constructor() {
    super('return_policies');
  }

  async findByProduct(productId) {
    const [rows] = await this.pool.query('SELECT * FROM return_policies WHERE product_id = ?', [productId]);
    return rows[0] || null;
  }

  async findAvailable({ limit, offset } = {}) {
    let sql = 'SELECT * FROM return_policies WHERE is_active = 1';
    const params = [];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async upsertByProduct(productId, data) {
    const existing = await this.findByProduct(productId);
    if (existing) {
      return this.update(existing.id, { ...data, updated_at: new Date() });
    }
    return this.create({ product_id: productId, ...data });
  }
}

module.exports = new ReturnPolicy();
