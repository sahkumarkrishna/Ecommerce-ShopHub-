const BaseModel = require('./base');

class ApprovalRequest extends BaseModel {
  constructor() {
    super('approval_requests');
  }

  async findByWorkflow(workflowId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM approval_requests WHERE workflow_id = ?';
    const params = [workflowId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByEntity(entity, entityId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM approval_requests WHERE entity = ? AND entityId = ? LIMIT 1',
      [entity, entityId]
    );
    return rows[0] || null;
  }

  async findPendingForUser(userId) {
    const [rows] = await this.pool.query(
      "SELECT * FROM approval_requests WHERE status = 'pending' AND JSON_CONTAINS(steps, JSON_QUOTE(?), '$.assignee') ORDER BY created_at DESC",
      [userId.toString()]
    );
    return rows;
  }
}

module.exports = new ApprovalRequest();
