const BaseModel = require('./base');

class Territory extends BaseModel {
  constructor() {
    super('territories');
  }

  async findByFSO(fsoId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM territories WHERE fieldSalesOfficer_id = ?', [fsoId]
    );
    return rows;
  }

  async findByRegionalOffice(regionalOfficeId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM territories WHERE regionalOffice_id = ?', [regionalOfficeId]
    );
    return rows;
  }

  async findActive() {
    const [rows] = await this.pool.query(
      "SELECT * FROM territories WHERE status = 'active' ORDER BY name"
    );
    return rows;
  }

  async findUnassigned() {
    const [rows] = await this.pool.query(
      "SELECT * FROM territories WHERE status = 'unassigned' ORDER BY name"
    );
    return rows;
  }
}

module.exports = new Territory();
