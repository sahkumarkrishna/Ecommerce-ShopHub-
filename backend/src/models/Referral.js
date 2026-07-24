const BaseModel = require('./base');

class Referral extends BaseModel {
  constructor() {
    super('referrals');
  }

  async findByReferrer(referrerId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM referrals WHERE referrer_id = ? ORDER BY created_at DESC', [referrerId]
    );
    return rows;
  }

  async findByCode(code) {
    const [rows] = await this.pool.query(
      'SELECT * FROM referrals WHERE referralCode = ? LIMIT 1', [code]
    );
    return rows[0] || null;
  }

  async findByReferred(referredId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM referrals WHERE referred_id = ? LIMIT 1', [referredId]
    );
    return rows[0] || null;
  }
}

module.exports = new Referral();
