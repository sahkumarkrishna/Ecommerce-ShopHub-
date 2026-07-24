const BaseModel = require('./base');

class CMSPage extends BaseModel {
  constructor() {
    super('cms_pages');
  }

  async findBySlug(slug) {
    const [rows] = await this.pool.query(
      "SELECT * FROM cms_pages WHERE slug = ? AND status = 'published' LIMIT 1", [slug]
    );
    return rows[0] || null;
  }

  async findByType(type, { limit, offset } = {}) {
    let sql = "SELECT * FROM cms_pages WHERE type = ? AND status = 'published'";
    const params = [type];
    sql += ' ORDER BY sortOrder, created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async incrementViews(id) {
    await this.pool.query('UPDATE cms_pages SET views = views + 1 WHERE id = ?', [id]);
  }

  async markHelpful(id, helpful) {
    const field = helpful ? 'helpful' : 'notHelpful';
    await this.pool.query(`UPDATE cms_pages SET ${field} = ${field} + 1 WHERE id = ?`, [id]);
  }
}

module.exports = new CMSPage();
