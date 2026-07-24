const BaseModel = require('./base');

class Streak extends BaseModel {
  constructor() {
    super('streaks');
  }

  async findByUser(userId) {
    const [rows] = await this.pool.query('SELECT * FROM streaks WHERE user_id = ?', [userId]);
    return rows[0] || null;
  }

  async getOrCreate(userId) {
    let streak = await this.findByUser(userId);
    if (!streak) {
      streak = await this.create({ user_id: userId });
    }
    return streak;
  }

  async getActivities(streakId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM streak_activities WHERE streak_id = ? ORDER BY date DESC', [streakId]
    );
    return rows;
  }

  async addActivity(streakId, type, points = 1) {
    const today = new Date().toISOString().slice(0, 10);
    const existing = await this.pool.query(
      'SELECT * FROM streak_activities WHERE streak_id = ? AND DATE(date) = ? AND type = ?',
      [streakId, today, type]
    );
    if (existing[0].length) return null;
    const [result] = await this.pool.query(
      'INSERT INTO streak_activities (streak_id, date, type, points) VALUES (?, NOW(), ?, ?)',
      [streakId, type, points]
    );
    await this.pool.query(
      'UPDATE streaks SET currentStreak = currentStreak + 1, totalPoints = totalPoints + ?, lastActivityDate = NOW() WHERE id = ?',
      [points, streakId]
    );
    const [updated] = await this.pool.query('SELECT * FROM streaks WHERE id = ?', [streakId]);
    if (updated[0].currentStreak > updated[0].longestStreak) {
      await this.pool.query(
        'UPDATE streaks SET longestStreak = ? WHERE id = ?',
        [updated[0].currentStreak, streakId]
      );
    }
    return result;
  }

  async resetStreak(streakId) {
    await this.pool.query(
      'UPDATE streaks SET currentStreak = 0 WHERE id = ?', [streakId]
    );
  }
}

module.exports = new Streak();
