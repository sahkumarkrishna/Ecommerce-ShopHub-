const BaseModel = require('./base');

class Seller extends BaseModel {
  constructor() {
    super('sellers');
  }

  async findByUser(userId) {
    const [rows] = await this.pool.query('SELECT * FROM sellers WHERE user_id = ?', [userId]);
    return rows[0] || null;
  }

  async findByStatus(status, { limit, offset, orderBy } = {}) {
    let sql = 'SELECT * FROM sellers WHERE status = ?';
    const params = [status];
    if (orderBy) sql += ` ORDER BY ${orderBy}`;
    else sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async search(query, { limit, offset } = {}) {
    let sql = 'SELECT * FROM sellers WHERE MATCH(business_name, description) AGAINST(? IN BOOLEAN MODE)';
    const params = [query];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async verify(id) {
    return this.update(id, { status: 'verified', verified_at: new Date() });
  }

  async updateRating(id, rating) {
    await this.pool.query(
      'UPDATE sellers SET average_rating = ?, total_reviews = total_reviews + 1 WHERE id = ?',
      [rating, id]
    );
    return this.findById(id);
  }

  async getWithProducts(id) {
    const seller = await this.findById(id);
    if (!seller) return null;
    const [products] = await this.pool.query(
      'SELECT * FROM products WHERE owner_id = ? ORDER BY created_at DESC',
      [id]
    );
    seller.products = products;
    return seller;
  }
}

module.exports = new Seller();
