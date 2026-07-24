const BaseModel = require('./base');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

class User extends BaseModel {
  constructor() {
    super('users');
  }

  async findByEmail(email) {
    const [rows] = await this.pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0] || null;
  }

  async findByEmailWithPassword(email) {
    const [rows] = await this.pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0] || null;
  }

  async findById(id) {
    const [rows] = await this.pool.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0] || null;
  }

  async matchPassword(enteredPassword, hashedPassword) {
    return await bcrypt.compare(enteredPassword, hashedPassword);
  }

  async create(data) {
    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      data.password = await bcrypt.hash(data.password, salt);
    }
    return super.create(data);
  }

  async updatePassword(id, password) {
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);
    await this.pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, id]);
  }

  async findActiveUsers(role) {
    let sql = 'SELECT * FROM users WHERE isActive = TRUE';
    const params = [];
    if (role) {
      sql += ' AND role = ?';
      params.push(role);
    }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findFSOs(clientId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM users WHERE role = ? AND isActive = TRUE',
      ['field_sales_officer']
    );
    return rows;
  }

  async getResetPasswordToken() {
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashed = crypto.createHash('sha256').update(resetToken).digest('hex');

    await this.pool.query(
      'UPDATE users SET resetPasswordToken = ?, resetPasswordExpire = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id IS NOT NULL',
      [hashed]
    );

    // We return the raw token to email, but store the hash
    // The actual per-user update is done via setResetPasswordToken
    return resetToken;
  }

  async setResetPasswordToken(userId, hashedToken) {
    await this.pool.query(
      'UPDATE users SET resetPasswordToken = ?, resetPasswordExpire = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?',
      [hashedToken, userId]
    );
  }

  async findByResetToken(hashedToken) {
    const [rows] = await this.pool.query(
      'SELECT * FROM users WHERE resetPasswordToken = ? AND resetPasswordExpire > NOW() LIMIT 1',
      [hashedToken]
    );
    return rows[0] || null;
  }

  async clearResetPasswordToken(userId) {
    await this.pool.query(
      'UPDATE users SET resetPasswordToken = NULL, resetPasswordExpire = NULL WHERE id = ?',
      [userId]
    );
  }
}

module.exports = new User();
