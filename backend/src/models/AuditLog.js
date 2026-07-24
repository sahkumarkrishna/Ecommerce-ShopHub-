const BaseModel = require('./base');

class AuditLog extends BaseModel {
  constructor() {
    super('audit_logs');
  }

  async findByUser(userId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM audit_logs WHERE user_id = ?';
    const params = [userId];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByEntity(entity, entityId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM audit_logs WHERE entity = ? AND entityId = ? ORDER BY created_at DESC',
      [entity, entityId]
    );
    return rows;
  }

  async findByAction(action, { limit, offset } = {}) {
    let sql = 'SELECT * FROM audit_logs WHERE action = ?';
    const params = [action];
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new AuditLog();
