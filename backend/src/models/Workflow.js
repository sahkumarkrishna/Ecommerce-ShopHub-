const BaseModel = require('./base');

class Workflow extends BaseModel {
  constructor() {
    super('workflows');
  }

  async findByType(type) {
    const [rows] = await this.pool.query(
      "SELECT * FROM workflows WHERE type = ? AND status = 'active' ORDER BY created_at DESC", [type]
    );
    return rows;
  }

  async findActive() {
    const [rows] = await this.pool.query(
      "SELECT * FROM workflows WHERE status = 'active' ORDER BY created_at DESC"
    );
    return rows;
  }
}

module.exports = new Workflow();
