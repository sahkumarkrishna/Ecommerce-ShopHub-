const BaseModel = require('./base');

class Category extends BaseModel {
  constructor() {
    super('categories');
  }

  async findByParent(parentId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM categories WHERE parent_id = ? ORDER BY sortOrder', [parentId]
    );
    return rows;
  }

  async findRoot() {
    const [rows] = await this.pool.query(
      'SELECT * FROM categories WHERE parent_id IS NULL AND isActive = TRUE ORDER BY sortOrder'
    );
    return rows;
  }

  async findBySlug(slug) {
    const [rows] = await this.pool.query('SELECT * FROM categories WHERE slug = ? LIMIT 1', [slug]);
    return rows[0] || null;
  }

  async generateSlug(name) {
    let slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const existing = await this.findBySlug(slug);
    if (existing) slug = `${slug}-${Date.now()}`;
    return slug;
  }

  async getChildren(categoryId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM categories WHERE parent_id = ? AND isActive = TRUE ORDER BY sortOrder', [categoryId]
    );
    return rows;
  }

  async getTree() {
    const roots = await this.findRoot();
    for (const root of roots) {
      root.children = await this.getChildren(root.id);
      for (const child of root.children) {
        child.children = await this.getChildren(child.id);
      }
    }
    return roots;
  }
}

module.exports = new Category();
