const BaseModel = require('./base');

class Order extends BaseModel {
  constructor() {
    super('orders');
  }

  async generateOrderNumber() {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const prefix = `ORD${year}${month}${day}`;
    const [rows] = await this.pool.query(
      "SELECT orderNumber FROM orders WHERE orderNumber LIKE ? ORDER BY orderNumber DESC LIMIT 1",
      [`${prefix}%`]
    );
    let seq = 1;
    if (rows.length) {
      const lastSeq = parseInt(rows[0].orderNumber.slice(-4), 10);
      if (!isNaN(lastSeq)) seq = lastSeq + 1;
    }
    return `${prefix}${seq.toString().padStart(4, '0')}`;
  }

  async createWithItems(orderData, items) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      if (!orderData.orderNumber) orderData.orderNumber = await this.generateOrderNumber();
      const keys = Object.keys(orderData);
      const placeholders = keys.map(() => '?').join(', ');
      const values = keys.map(k => {
        const val = orderData[k];
        return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
      });
      const [orderResult] = await conn.query(
        `INSERT INTO orders (${keys.map(k => `\`${k}\``).join(', ')}) VALUES (${placeholders})`,
        values
      );
      const orderId = orderResult.insertId;
      for (const item of items) {
        const itemKeys = { ...item, order_id: orderId };
        const iKeys = Object.keys(itemKeys);
        const iPlaceholders = iKeys.map(() => '?').join(', ');
        const iValues = iKeys.map(k => {
          const val = itemKeys[k];
          return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
        });
        await conn.query(
          `INSERT INTO order_items (${iKeys.map(k => `\`${k}\``).join(', ')}) VALUES (${iPlaceholders})`,
          iValues
        );
      }
      await conn.commit();
      return this.findById(orderId);
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async getItems(orderId) {
    const [rows] = await this.pool.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    return rows;
  }

  async findByClient(clientId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM orders WHERE client_id = ?';
    const params = [clientId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByCustomer(customerId, { limit, offset } = {}) {
    let sql = 'SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC';
    const params = [customerId];
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findByFSO(fsoId, { limit, offset, status } = {}) {
    let sql = 'SELECT * FROM orders WHERE fieldSalesOfficer_id = ?';
    const params = [fsoId];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }
    if (offset) { sql += ' OFFSET ?'; params.push(parseInt(offset)); }
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async updateStatus(id, newStatus) {
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const updates = { status: newStatus };
    switch (newStatus) {
      case 'delivered': updates.deliveredAt = now; updates.fulfillmentStatus = 'fulfilled'; break;
      case 'shipped': updates.shippedAt = now; break;
      case 'cancelled': updates.cancelledAt = now; break;
      case 'returned': updates.returnApprovedAt = now; updates.fulfillmentStatus = 'returned'; break;
      case 'refunded': updates.refundedAt = now; break;
    }
    return this.update(id, updates);
  }

  async getOrderStats(clientId, startDate, endDate) {
    let sql = "SELECT status, COUNT(*) as count, SUM(total) as totalAmount FROM orders WHERE client_id = ?";
    const params = [clientId];
    if (startDate) { sql += ' AND created_at >= ?'; params.push(startDate); }
    if (endDate) { sql += ' AND created_at <= ?'; params.push(endDate); }
    sql += ' GROUP BY status';
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = new Order();
