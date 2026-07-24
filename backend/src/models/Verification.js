const BaseModel = require('./base');

class Verification extends BaseModel {
  constructor() {
    super('verifications');
  }

  async findPending(userId, type) {
    const [rows] = await this.pool.query(
      "SELECT * FROM verifications WHERE user_id = ? AND type = ? AND status IN ('pending','submitted') ORDER BY created_at DESC LIMIT 1",
      [userId, type]
    );
    return rows[0] || null;
  }

  async findByUser(userId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM verifications WHERE user_id = ? ORDER BY created_at DESC', [userId]
    );
    return rows;
  }

  async markVerified(id, verifiedBy) {
    await this.pool.query(
      'UPDATE verifications SET status = ?, verifiedAt = NOW(), verifiedBy_id = ? WHERE id = ?',
      ['verified', verifiedBy, id]
    );
  }

  async markRejected(id, reason) {
    await this.pool.query(
      'UPDATE verifications SET status = ?, rejectionReason = ? WHERE id = ?',
      ['rejected', reason, id]
    );
  }

  async incrementAttempts(id) {
    await this.pool.query('UPDATE verifications SET attempts = attempts + 1 WHERE id = ?', [id]);
  }

  async expireOld() {
    await this.pool.query(
      "UPDATE verifications SET status = 'expired' WHERE status IN ('pending','submitted') AND expiresAt < NOW()"
    );
  }
}

module.exports = new Verification();
