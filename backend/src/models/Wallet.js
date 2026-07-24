const BaseModel = require('./base');

class Wallet extends BaseModel {
  constructor() {
    super('wallets');
  }

  async findByUser(userId) {
    const [rows] = await this.pool.query('SELECT * FROM wallets WHERE user_id = ?', [userId]);
    return rows[0] || null;
  }

  async getOrCreate(userId) {
    let wallet = await this.findByUser(userId);
    if (!wallet) {
      wallet = await this.create({ user_id: userId });
    }
    return wallet;
  }

  async getBalance(userId) {
    const wallet = await this.findByUser(userId);
    if (!wallet) return { commission: 0, bonus: 0, cashback: 0, referral: 0, total: 0 };
    return {
      commission: wallet.balance_commission,
      bonus: wallet.balance_bonus,
      cashback: wallet.balance_cashback,
      referral: wallet.balance_referral,
      total: wallet.balance_commission + wallet.balance_bonus + wallet.balance_cashback + wallet.balance_referral,
    };
  }

  async credit(userId, walletType, amount, options = {}) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      const wallet = await this.getOrCreate(userId);
      const field = `balance_${walletType}`;
      await conn.query(`UPDATE wallets SET ${field} = ${field} + ?, totalEarned = totalEarned + ? WHERE id = ?`,
        [amount, amount, wallet.id]);
      const [updated] = await conn.query(`SELECT ${field} as balance FROM wallets WHERE id = ?`, [wallet.id]);
      const balance = updated[0][field];
      await conn.query(
        'INSERT INTO wallet_transactions (wallet_id, user_id, type, walletType, amount, balance, status, reference_type, reference_id, description, metadata, processedBy_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [wallet.id, userId, 'credit', walletType, amount, balance, options.status || 'completed', options.referenceType || null, options.referenceId || null, options.description || null, JSON.stringify(options.metadata || null), options.processedBy || null]
      );
      await conn.commit();
      return { walletId: wallet.id, balance };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async debit(userId, walletType, amount, options = {}) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      const wallet = await this.getOrCreate(userId);
      const field = `balance_${walletType}`;
      const [current] = await conn.query(`SELECT ${field} as balance FROM wallets WHERE id = ?`, [wallet.id]);
      if (current[0].balance < amount) throw new Error('Insufficient balance');
      await conn.query(`UPDATE wallets SET ${field} = ${field} - ?, totalWithdrawn = totalWithdrawn + ? WHERE id = ?`,
        [amount, amount, wallet.id]);
      const [updated] = await conn.query(`SELECT ${field} as balance FROM wallets WHERE id = ?`, [wallet.id]);
      const balance = updated[0][field];
      await conn.query(
        'INSERT INTO wallet_transactions (wallet_id, user_id, type, walletType, amount, balance, status, reference_type, reference_id, description, processedBy_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [wallet.id, userId, 'debit', walletType, amount, balance, options.status || 'completed', options.referenceType || null, options.referenceId || null, options.description || null, options.processedBy || null]
      );
      await conn.commit();
      return { walletId: wallet.id, balance };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async getTransactions(userId, { limit, offset, type, walletType } = {}) {
    let sql = 'SELECT * FROM wallet_transactions WHERE user_id = ?';
    const params = [userId];
    if (type) { sql += ' AND type = ?'; params.push(type); }
    if (walletType) { sql += ' AND walletType = ?'; params.push(walletType); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new Wallet();
