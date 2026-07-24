const BaseModel = require('./base');

class Branch extends BaseModel {
  constructor() {
    super('branches');
  }

  async findByRegionalOffice(regionalOfficeId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM branches WHERE regionalOffice_id = ?', [regionalOfficeId]
    );
    return rows;
  }

  async findActive() {
    const [rows] = await this.pool.query(
      "SELECT * FROM branches WHERE status = 'active' ORDER BY name"
    );
    return rows;
  }
}

module.exports = new Branch();
