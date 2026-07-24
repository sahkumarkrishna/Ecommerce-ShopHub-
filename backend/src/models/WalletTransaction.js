const BaseModel = require('./base');

class WalletTransaction extends BaseModel {
  constructor() {
    super('wallet_transactions');
  }

  async findByWallet(walletId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM wallet_transactions WHERE wallet_id = ? ORDER BY created_at DESC';
    const params = [walletId];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new WalletTransaction();
