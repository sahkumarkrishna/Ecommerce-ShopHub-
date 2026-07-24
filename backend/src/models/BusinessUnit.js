const BaseModel = require('./base');

class BusinessUnit extends BaseModel {
  constructor() {
    super('business_units');
  }

  async findActive() {
    const [rows] = await this.pool.query(
      "SELECT * FROM business_units WHERE status = 'active' ORDER BY name"
    );
    return rows;
  }

  async findByParent(parentUnitId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM business_units WHERE parentUnit_id = ?', [parentUnitId]
    );
    return rows;
  }
}

module.exports = new BusinessUnit();
