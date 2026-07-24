const BaseModel = require('./base');

class Product extends BaseModel {
  constructor() {
    super('products');
  }

  async findByOwner(ownerId, status, { limit, offset, orderBy } = {}) {
    let sql = 'SELECT * FROM products WHERE owner_id = ?';
    const params = [ownerId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (orderBy) sql += ` ORDER BY ${orderBy}`;
    else sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async search(query, options = {}) {
    let sql = 'SELECT * FROM products WHERE MATCH(name, description, sku) AGAINST(? IN BOOLEAN MODE)';
    const params = [query];
    if (options.ownerId) { sql += ' AND owner_id = ?'; params.push(options.ownerId); }
    if (options.status) { sql += ' AND status = ?'; params.push(options.status); }
    if (options.limit) { sql += ' LIMIT ?'; params.push(parseInt(options.limit)); }
    if (options.offset) { sql += ' OFFSET ?'; params.push(parseInt(options.offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByCategory(category, { limit, offset } = {}) {
    let sql = 'SELECT * FROM products WHERE category = ? AND status = ?';
    const params = [category, 'active'];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findFeatured(limit = 10) {
    const [rows] = await this.pool.query(
      'SELECT * FROM products WHERE isFeatured = TRUE AND status = ? ORDER BY created_at DESC LIMIT ?',
      ['active', limit]
    );
    return rows;
  }

  async updateStock(id, quantity) {
    await this.pool.query(
      'UPDATE products SET stock = stock + ? WHERE id = ?',
      [quantity, id]
    );
  }

  async incrementSales(id, amount) {
    await this.pool.query(
      'UPDATE products SET totalSold = totalSold + 1, totalRevenue = totalRevenue + ? WHERE id = ?',
      [amount, id]
    );
  }

  async getWithVariants(id) {
    const product = await this.findById(id);
    if (!product) return null;
    const [colorVariants] = await this.pool.query(
      'SELECT * FROM product_color_variants WHERE product_id = ?', [id]
    );
    for (const cv of colorVariants) {
      const [images] = await this.pool.query(
        'SELECT * FROM product_variant_images WHERE colorVariant_id = ?', [cv.id]
      );
      const [sizes] = await this.pool.query(
        'SELECT * FROM product_variant_sizes WHERE colorVariant_id = ?', [cv.id]
      );
      cv.images = images;
      cv.sizes = sizes;
    }
    product.colorVariants = colorVariants;
    return product;
  }
}

module.exports = new Product();
