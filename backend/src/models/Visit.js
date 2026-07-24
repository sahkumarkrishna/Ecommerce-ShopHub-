const BaseModel = require('./base');

class Visit extends BaseModel {
  constructor() {
    super('visits');
  }

  async findByFSO(fsoId, { limit, offset, startDate, endDate, visitType } = {}) {
    let sql = 'SELECT * FROM visits WHERE fieldSalesOfficer_id = ?';
    const params = [fsoId];
    if (startDate) { sql += ' AND visitDate >= ?'; params.push(startDate); }
    if (endDate) { sql += ' AND visitDate <= ?'; params.push(endDate); }
    if (visitType) { sql += ' AND visitType = ?'; params.push(visitType); }
    sql += ' ORDER BY visitDate DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getStats(fsoId, startDate, endDate) {
    let sql = "SELECT visitType, outcome, COUNT(*) as count, SUM(orderAmount) as totalOrderAmount FROM visits WHERE fieldSalesOfficer_id = ?";
    const params = [fsoId];
    if (startDate) { sql += ' AND visitDate >= ?'; params.push(startDate); }
    if (endDate) { sql += ' AND visitDate <= ?'; params.push(endDate); }
    sql += ' GROUP BY visitType, outcome';
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new Visit();
