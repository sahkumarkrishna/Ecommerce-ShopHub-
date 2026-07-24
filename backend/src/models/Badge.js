const BaseModel = require('./base');

class Badge extends BaseModel {
  constructor() {
    super('badges');
  }

  async findActive() {
    const [rows] = await this.pool.query(
      "SELECT * FROM badges WHERE isActive = TRUE ORDER BY category, tier"
    );
    return rows;
  }

  async findByCategory(category) {
    const [rows] = await this.pool.query(
      "SELECT * FROM badges WHERE category = ? AND isActive = TRUE ORDER BY tier", [category]
    );
    return rows;
  }
}

module.exports = new Badge();
