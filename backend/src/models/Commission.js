const BaseModel = require('./base');

class Commission extends BaseModel {
  constructor() {
    super('commissions');
  }

  async findByFSO(fsoId, { limit, offset, status, startDate, endDate } = {}) {
    let sql = 'SELECT * FROM commissions WHERE fieldSalesOfficer_id = ?';
    const params = [fsoId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (startDate) { sql += ' AND created_at >= ?'; params.push(startDate); }
    if (endDate) { sql += ' AND created_at <= ?'; params.push(endDate); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByClient(clientId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM commissions WHERE client_id = ?';
    const params = [clientId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getSummaryForFSO(fsoId, startDate, endDate) {
    let sql = "SELECT status, COUNT(*) as count, SUM(commissionAmount) as totalAmount FROM commissions WHERE fieldSalesOfficer_id = ?";
    const params = [fsoId];
    if (startDate) { sql += ' AND created_at >= ?'; params.push(startDate); }
    if (endDate) { sql += ' AND created_at <= ?'; params.push(endDate); }
    sql += ' GROUP BY status';
    const [rows] = await this.pool.query(sql, params);
    return rows.reduce((acc, item) => {
      acc[item.status] = { count: item.count, totalAmount: item.totalAmount };
      return acc;
    }, {});
  }

  async getMonthlyReport(fsoId, year, month) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);
    const sql = "SELECT status, DAY(created_at) as day, COUNT(*) as count, SUM(commissionAmount) as totalAmount FROM commissions WHERE fieldSalesOfficer_id = ? AND created_at >= ? AND created_at <= ? GROUP BY status, DAY(created_at)";
    const [rows] = await this.pool.query(sql, [fsoId, startDate, endDate]);
    return rows;
  }

  async setPeriod(data) {
    if (!data.period_year) {
      const date = new Date();
      data.period_year = date.getFullYear();
      data.period_month = date.getMonth() + 1;
      data.period_week = Math.ceil(date.getDate() / 7);
    }
    return data;
  }
}

module.exports = new Commission();
