const BaseModel = require('./base');

class Lead extends BaseModel {
  constructor() {
    super('leads');
  }

  async findByAssigned(assignedToId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM leads WHERE assignedTo_id = ?';
    const params = [assignedToId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByClient(clientId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM leads WHERE client_id = ?';
    const params = [clientId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getStats(clientId) {
    const sql = clientId
      ? "SELECT status, COUNT(*) as count, SUM(estimatedValue) as totalValue FROM leads WHERE client_id = ? GROUP BY status"
      : "SELECT status, COUNT(*) as count, SUM(estimatedValue) as totalValue FROM leads GROUP BY status";
    const params = clientId ? [clientId] : [];
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getTopLeads(limit = 10) {
    const [rows] = await this.pool.query(
      'SELECT * FROM leads ORDER BY score DESC LIMIT ?', [limit]
    );
    return rows;
  }
}

module.exports = new Lead();
