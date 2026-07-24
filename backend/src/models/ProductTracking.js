const BaseModel = require('./base');

class ProductTracking extends BaseModel {
  constructor() {
    super('product_tracking');
  }

  async findByEntity(entityType, entityId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM product_tracking WHERE entityType = ? AND entityId = ?';
    const params = [entityType, entityId];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByOrder(orderId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM product_tracking WHERE order_id = ? ORDER BY created_at DESC', [orderId]
    );
    return rows;
  }

  async findByProduct(productId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM product_tracking WHERE product_id = ? ORDER BY created_at DESC', [productId]
    );
    return rows;
  }

  async findByClient(clientId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM product_tracking WHERE client_id = ?';
    const params = [clientId];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getTimeline(entityType, entityId) {
    return this.findByEntity(entityType, entityId, { limit: 100 });
  }
}

module.exports = new ProductTracking();
