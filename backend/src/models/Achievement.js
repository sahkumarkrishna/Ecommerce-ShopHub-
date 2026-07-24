const BaseModel = require('./base');

class Achievement extends BaseModel {
  constructor() {
    super('achievements');
  }

  async findByUser(userId) {
    const [rows] = await this.pool.query(
      'SELECT a.*, b.name as badgeName, b.icon as badgeIcon, b.category as badgeCategory, b.tier as badgeTier, b.points as badgePoints FROM achievements a JOIN badges b ON a.badge_id = b.id WHERE a.user_id = ? ORDER BY a.earnedAt DESC',
      [userId]
    );
    return rows;
  }

  async findByBadge(badgeId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM achievements WHERE badge_id = ?', [badgeId]
    );
    return rows;
  }

  async hasEarned(userId, badgeId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM achievements WHERE user_id = ? AND badge_id = ? LIMIT 1',
      [userId, badgeId]
    );
    return rows[0] || null;
  }
}

module.exports = new Achievement();
