const BaseModel = require('./base');

class OrdersData extends BaseModel {
  constructor() {
    super('orders_data');
  }

  async findByOwner(ownerId, { limit, offset, orderBy, orderStatus } = {}) {
    let sql = 'SELECT * FROM orders_data WHERE owner_id = ?';
    const params = [ownerId];
    if (orderStatus) { sql += ' AND orderStatus = ?'; params.push(orderStatus); }
    sql += ` ORDER BY ${orderBy || 'created_at DESC'}`;
    if (limit) { sql += ` LIMIT ${parseInt(limit)}`; }
    if (offset) { sql += ` OFFSET ${parseInt(offset)}`; }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async countByOwner(ownerId, orderStatus) {
    let sql = 'SELECT COUNT(*) as count FROM orders_data WHERE owner_id = ?';
    const params = [ownerId];
    if (orderStatus) { sql += ' AND orderStatus = ?'; params.push(orderStatus); }
    const [rows] = await this.pool.query(sql, params);
    return rows[0].count;
  }

  async search(ownerId, query, { limit, offset } = {}) {
    let sql = 'SELECT * FROM orders_data WHERE owner_id = ? AND MATCH(name, brand, category, orderNumber) AGAINST(? IN BOOLEAN MODE)';
    const params = [ownerId, query];
    if (limit) { sql += ` LIMIT ${parseInt(limit)}`; }
    if (offset) { sql += ` OFFSET ${parseInt(offset)}`; }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new OrdersData();
