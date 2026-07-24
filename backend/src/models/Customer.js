const BaseModel = require('./base');

class Customer extends BaseModel {
  constructor() {
    super('customers');
  }

  async findByClient(clientId, { limit, offset, status, search } = {}) {
    let sql = 'SELECT * FROM customers WHERE client_id = ?';
    const params = [clientId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (search) { sql += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ? OR companyName LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByFSO(fsoId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM customers WHERE fieldSalesOfficer_id = ?';
    const params = [fsoId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async getAddresses(customerId) {
    const [rows] = await this.pool.query('SELECT * FROM customer_addresses WHERE customer_id = ?', [customerId]);
    return rows;
  }

  async addAddress(customerId, addressData) {
    const data = { ...addressData, customer_id: customerId };
    const pool = this.pool;
    const keys = Object.keys(data);
    const placeholders = keys.map(() => '?').join(', ');
    const values = keys.map(k => {
      const val = data[k];
      return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
    });
    const [result] = await pool.query(
      `INSERT INTO customer_addresses (${keys.map(k => `\`${k}\``).join(', ')}) VALUES (${placeholders})`,
      values
    );
    return { id: result.insertId, ...data };
  }

  async getNotes(customerId) {
    const [rows] = await this.pool.query('SELECT * FROM customer_notes WHERE customer_id = ? ORDER BY created_at DESC', [customerId]);
    return rows;
  }

  async addNote(customerId, noteData) {
    const data = { ...noteData, customer_id: customerId };
    const pool = this.pool;
    const keys = Object.keys(data);
    const placeholders = keys.map(() => '?').join(', ');
    const values = keys.map(k => {
      const val = data[k];
      return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
    });
    const [result] = await pool.query(
      `INSERT INTO customer_notes (${keys.map(k => `\`${k}\``).join(', ')}) VALUES (${placeholders})`,
      values
    );
    return { id: result.insertId, ...data };
  }

  async updateStats(customerId) {
    const [stats] = await this.pool.query(
      'SELECT COUNT(*) as totalOrders, COALESCE(SUM(total), 0) as totalSpent, MAX(created_at) as lastOrderDate FROM orders WHERE customer_id = ?',
      [customerId]
    );
    if (stats[0]) {
      await this.update(customerId, {
        totalOrders: stats[0].totalOrders,
        totalSpent: stats[0].totalSpent,
        lastOrderDate: stats[0].lastOrderDate,
      });
    }
  }
}

module.exports = new Customer();
