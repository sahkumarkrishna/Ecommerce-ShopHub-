const BaseModel = require('./base');

class RegionalOffice extends BaseModel {
  constructor() {
    super('regional_offices');
  }

  async findByBusinessUnit(businessUnitId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM regional_offices WHERE businessUnit_id = ?', [businessUnitId]
    );
    return rows;
  }

  async findActive() {
    const [rows] = await this.pool.query(
      "SELECT * FROM regional_offices WHERE status = 'active' ORDER BY name"
    );
    return rows;
  }
}

module.exports = new RegionalOffice();
