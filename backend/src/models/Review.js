const BaseModel = require('./base');

class Review extends BaseModel {
  constructor() {
    super('reviews');
  }

  async findByProduct(productId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM reviews WHERE product_id = ? AND isApproved = TRUE ORDER BY created_at DESC';
    const params = [productId];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByUser(userId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM reviews WHERE user_id = ? ORDER BY created_at DESC', [userId]
    );
    return rows;
  }

  async findByProductAndUser(productId, userId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM reviews WHERE product_id = ? AND user_id = ? LIMIT 1', [productId, userId]
    );
    return rows[0] || null;
  }

  async getAverageRating(productId) {
    const [rows] = await this.pool.query(
      "SELECT AVG(rating) as averageRating, COUNT(*) as totalReviews FROM reviews WHERE product_id = ? AND isApproved = TRUE",
      [productId]
    );
    return rows[0] || { averageRating: 0, totalReviews: 0 };
  }
}

module.exports = new Review();
