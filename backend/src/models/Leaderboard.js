const BaseModel = require('./base');

class Leaderboard extends BaseModel {
  constructor() {
    super('leaderboards');
  }

  async findByPeriod(period, periodStart, { limit } = {}) {
    let sql = 'SELECT l.*, u.name, u.avatar FROM leaderboards l JOIN users u ON l.user_id = u.id WHERE l.period = ? AND l.periodStart = ?';
    const params = [period, periodStart];
    sql += ' ORDER BY l.score DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByUser(userId, period) {
    let sql = 'SELECT * FROM leaderboards WHERE user_id = ?';
    const params = [userId];
    if (period) { sql += ' AND period = ?'; params.push(period); }
    sql += ' ORDER BY periodStart DESC';
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findTop(period, periodStart, limit = 10) {
    return this.findByPeriod(period, periodStart, { limit });
  }
}

module.exports = new Leaderboard();
