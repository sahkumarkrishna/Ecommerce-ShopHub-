const BaseModel = require('./base');

class UserMission extends BaseModel {
  constructor() {
    super('user_missions');
  }

  async findByUser(userId, { status } = {}) {
    let sql = 'SELECT um.*, m.name as missionName, m.description as missionDescription, m.type as missionType FROM user_missions um JOIN missions m ON um.mission_id = m.id WHERE um.user_id = ?';
    const params = [userId];
    if (status) { sql += ' AND um.status = ?'; params.push(status); }
    sql += ' ORDER BY um.created_at DESC';
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByMission(missionId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM user_missions WHERE mission_id = ?';
    const params = [missionId];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async updateProgress(id, progress) {
    await this.pool.query('UPDATE user_missions SET progress = ? WHERE id = ?', [progress, id]);
  }
}

module.exports = new UserMission();
