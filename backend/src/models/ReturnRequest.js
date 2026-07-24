const BaseModel = require('./base');

class ReturnRequest extends BaseModel {
  constructor() {
    super('return_requests');
  }

  async generateReturnNumber() {
    const date = new Date();
    const y = date.getFullYear().toString().slice(-2);
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const d = date.getDate().toString().padStart(2, '0');
    const prefix = `RET${y}${m}${d}`;
    const [rows] = await this.pool.query(
      "SELECT returnNumber FROM return_requests WHERE returnNumber LIKE ? ORDER BY returnNumber DESC LIMIT 1",
      [`${prefix}%`]
    );
    let seq = 1;
    if (rows.length) {
      const lastSeq = parseInt(rows[0].returnNumber.slice(-4), 10);
      if (!isNaN(lastSeq)) seq = lastSeq + 1;
    }
    return `${prefix}${seq.toString().padStart(4, '0')}`;
  }

  async createWithItems(data, items) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      if (!data.returnNumber) data.returnNumber = await this.generateReturnNumber();
      const keys = Object.keys(data);
      const placeholders = keys.map(() => '?').join(', ');
      const values = keys.map(k => {
        const val = data[k];
        return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
      });
      const [result] = await conn.query(
        `INSERT INTO return_requests (${keys.map(k => `\`${k}\``).join(', ')}) VALUES (${placeholders})`,
        values
      );
      const returnId = result.insertId;
      for (const item of items) {
        const itemData = { ...item, returnRequest_id: returnId };
        const iKeys = Object.keys(itemData);
        const iPlaceholders = iKeys.map(() => '?').join(', ');
        const iValues = iKeys.map(k => itemData[k]);
        await conn.query(
          `INSERT INTO return_items (${iKeys.map(k => `\`${k}\``).join(', ')}) VALUES (${iPlaceholders})`,
          iValues
        );
      }
      await conn.commit();
      return this.findById(returnId);
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async getItems(returnId) {
    const [rows] = await this.pool.query('SELECT * FROM return_items WHERE returnRequest_id = ?', [returnId]);
    return rows;
  }

  async findByOrder(orderId) {
    const [rows] = await this.pool.query('SELECT * FROM return_requests WHERE order_id = ?', [orderId]);
    return rows;
  }

  async findByCustomer(customerId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM return_requests WHERE customer_id = ?';
    const params = [customerId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByClient(clientId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM return_requests WHERE client_id = ?';
    const params = [clientId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new ReturnRequest();
