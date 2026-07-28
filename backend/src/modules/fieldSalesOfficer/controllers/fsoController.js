const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Order = require('../../../models/Order');
const Product = require('../../../models/Product');
const Customer = require('../../../models/Customer');
const Commission = require('../../../models/Commission');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

async function populateOrder(order) {
  if (!order) return null;
  const [customer, fso, client, items] = await Promise.all([
    order.customer_id ? Customer.findById(order.customer_id) : null,
    order.fieldSalesOfficer_id ? User.findById(order.fieldSalesOfficer_id) : null,
    order.client_id ? User.findById(order.client_id) : null,
    Order.getItems(order.id),
  ]);
  return {
    ...order,
    customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone, email: customer.email, companyName: customer.companyName } : null,
    fieldSalesOfficer: fso ? { id: fso.id, name: fso.name, email: fso.email, employeeId: fso.employeeId } : null,
    client: client ? { id: client.id, name: client.name, company_name: client.company_name, company_phone: client.company_phone } : null,
    items,
  };
}

// ======================== DASHBOARD ========================
exports.getDashboard = asyncHandler(async (req, res, next) => {
  const fsoId = req.user.id;
  const pool = getPool();

  const [orderStats] = await pool.query(`
    SELECT
      COUNT(*) as totalOrders,
      COALESCE(SUM(total), 0) as totalRevenue,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingOrders,
      SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processingOrders,
      SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) as shippedOrders,
      SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as deliveredOrders,
      SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelledOrders
    FROM orders WHERE fieldSalesOfficer_id = ?
  `, [fsoId]);

  const [customerStats] = await pool.query(`
    SELECT
      COUNT(*) as totalCustomers,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as activeCustomers
    FROM customers WHERE fieldSalesOfficer_id = ?
  `, [fsoId]);

  const [commissionStats] = await pool.query(`
    SELECT
      COUNT(*) as totalCommissions,
      COALESCE(SUM(commissionAmount), 0) as totalEarned,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN commissionAmount ELSE 0 END), 0) as pendingAmount,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN commissionAmount ELSE 0 END), 0) as paidAmount
    FROM commissions WHERE fieldSalesOfficer_id = ?
  `, [fsoId]);

  const [recentOrders] = await pool.query(`
    SELECT o.*, c.name as customer_name FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    WHERE o.fieldSalesOfficer_id = ? ORDER BY o.created_at DESC LIMIT 5
  `, [fsoId]);

  const recentOrdersPopulated = await Promise.all(recentOrders.map(populateOrder));

  res.status(200).json({
    success: true,
    data: {
      orders: orderStats[0] || { totalOrders: 0, totalRevenue: 0, pendingOrders: 0, processingOrders: 0, shippedOrders: 0, deliveredOrders: 0, cancelledOrders: 0 },
      customers: customerStats[0] || { totalCustomers: 0, activeCustomers: 0 },
      commissions: commissionStats[0] || { totalCommissions: 0, totalEarned: 0, pendingAmount: 0, paidAmount: 0 },
      recentOrders: recentOrdersPopulated,
    },
  });
});

// ======================== ORDERS ========================
exports.getOrders = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, sort = '-created_at' } = req.query;
  const conditions = ['o.fieldSalesOfficer_id = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('o.status = ?'); params.push(status); }
  if (search) {
    conditions.push('(o.orderNumber LIKE ? OR c.name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `o.${sort.slice(1)} DESC` : `o.${sort} ASC`;

  const pool = getPool();
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as cnt FROM orders o LEFT JOIN customers c ON o.customer_id = c.id WHERE ${whereClause}`,
    params
  );
  const total = countResult[0].cnt;

  const [orders] = await pool.query(
    `SELECT o.* FROM orders o LEFT JOIN customers c ON o.customer_id = c.id WHERE ${whereClause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const populatedOrders = await Promise.all(orders.map(populateOrder));

  res.status(200).json({
    success: true, count: populatedOrders.length, total,
    totalPages: Math.ceil(total / limitNum), currentPage: pageNum,
    data: populatedOrders,
  });
});

exports.updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status, notes } = req.body;
  const pool = getPool();
  const [result] = await pool.query(
    'UPDATE orders SET status = ?, notes = COALESCE(?, notes), updated_at = NOW() WHERE id = ? AND fieldSalesOfficer_id = ?',
    [status, notes || null, req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return next(new ErrorResponse('Order not found', 404));

  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  const order = rows[0];

  const EVENT_MAP = {
    pending: { event: 'order_placed', title: 'Order Placed', status: 'info', description: 'Order is pending confirmation' },
    processing: { event: 'order_processing', title: 'Order Processing', status: 'info', description: 'Order is being processed' },
    packed: { event: 'order_packed', title: 'Order Packed', status: 'success', description: 'Order has been packed' },
    shipped: { event: 'order_shipped', title: 'Order Shipped', status: 'success', description: 'Order has been shipped' },
    out_for_delivery: { event: 'order_out_for_delivery', title: 'Out for Delivery', status: 'info', description: 'Order is out for delivery' },
    delivered: { event: 'order_delivered', title: 'Order Delivered', status: 'success', description: 'Order has been delivered' },
    completed: { event: 'order_completed', title: 'Order Completed', status: 'success', description: 'Order completed successfully' },
    cancelled: { event: 'order_cancelled', title: 'Order Cancelled', status: 'error', description: notes || 'Order has been cancelled' },
    returned: { event: 'order_returned', title: 'Order Returned', status: 'warning', description: 'Order has been returned' },
    refunded: { event: 'order_refunded', title: 'Order Refunded', status: 'warning', description: 'Order has been refunded' },
  };

  const evt = EVENT_MAP[status];
  if (evt) {
    await pool.query(
      `INSERT INTO product_tracking (entityType, entityId, order_id, client_id, fieldSalesOfficer_id, customer_id, event, status, title, description, performedBy_id, performedByRole, created_at)
       VALUES ('order', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'field_sales_officer', NOW())`,
      [order.id, order.id, order.client_id, req.user.id, order.customer_id, evt.event, evt.status, evt.title, evt.description, req.user.id]
    );
  }

  if (status === 'delivered') {
    const [existing] = await pool.query('SELECT id FROM commissions WHERE order_id = ?', [order.id]);
    if (!existing.length) {
      const orderAmount = Number(order.total) || 0;
      const commissionRate = 5.00;
      const commissionAmount = Math.round(orderAmount * commissionRate / 100 * 100) / 100;
      await pool.query(
        `INSERT INTO commissions (fieldSalesOfficer_id, client_id, order_id, customer_id, orderAmount, commissionRate, commissionAmount, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [req.user.id, order.client_id, order.id, order.customer_id, orderAmount, commissionRate, commissionAmount]
      );
    }
  }

  const populated = await populateOrder(order);
  res.status(200).json({ success: true, data: populated });
});

// ======================== CUSTOMERS ========================
exports.getCustomers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, status, type, sort = '-created_at' } = req.query;
  const conditions = ['fieldSalesOfficer_id = ?'];
  const params = [req.user.id];
  if (search) { conditions.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR companyName LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (type) { conditions.push('type = ?'); params.push(type); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [customers, total] = await Promise.all([
    Customer.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Customer.count(whereClause, params),
  ]);

  const enriched = await Promise.all(customers.map(async (c) => {
    const client = c.client_id ? await User.findById(c.client_id) : null;
    return { ...c, client: client ? { id: client.id, name: client.name, company_name: client.company_name } : null };
  }));

  res.status(200).json({ success: true, count: enriched.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: enriched });
});

exports.getCustomer = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM customers WHERE id = ? AND fieldSalesOfficer_id = ?', [req.params.id, req.user.id]);
  if (!rows.length) return next(new ErrorResponse('Customer not found', 404));
  const customer = rows[0];
  const client = customer.client_id ? await User.findById(customer.client_id) : null;
  res.status(200).json({ success: true, data: { ...customer, client: client ? { id: client.id, name: client.name, company_name: client.company_name } : null } });
});

// ======================== SELLERS / CLIENTS ========================
exports.getSellers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, status, sort = '-created_at' } = req.query;
  const pool = getPool();
  const conditions = ['u.role = ?'];
  const params = ['client'];
  if (search) { conditions.push('(u.name LIKE ? OR u.email LIKE ? OR u.company_name LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { conditions.push('u.isActive = ?'); params.push(status === 'active' ? 1 : 0); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `u.${sort.slice(1)} DESC` : `u.${sort} ASC`;

  const [countResult] = await pool.query(`SELECT COUNT(*) as cnt FROM users u ${whereClause}`, params);
  const total = countResult[0].cnt;

  const [sellers] = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.company_name, u.company_phone, u.company_email, u.isActive, u.created_at,
      (SELECT COUNT(*) FROM orders WHERE client_id = u.id) as totalOrders,
      (SELECT COALESCE(SUM(total), 0) FROM orders WHERE client_id = u.id) as totalRevenue,
      (SELECT COUNT(*) FROM customers WHERE client_id = u.id) as totalCustomers
    FROM users u ${whereClause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.status(200).json({ success: true, count: sellers.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: sellers });
});

// ======================== PRODUCTS ========================
exports.getProducts = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, status, category, sort = '-created_at' } = req.query;
  const conditions = [];
  const params = [];
  if (search) { conditions.push('(p.name LIKE ? OR p.sku LIKE ? OR p.brand LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { conditions.push('p.status = ?'); params.push(status); }
  if (category) { conditions.push('p.category = ?'); params.push(category); }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `p.${sort.slice(1)} DESC` : `p.${sort} ASC`;

  const pool = getPool();
  const [countResult] = await pool.query(`SELECT COUNT(*) as cnt FROM products p ${whereClause}`, params);
  const total = countResult[0].cnt;

  const [products] = await pool.query(
    `SELECT p.*, u.name as owner_name, u.email as owner_email FROM products p
     LEFT JOIN users u ON p.owner_id = u.id
     ${whereClause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.status(200).json({ success: true, count: products.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: products });
});

// ======================== COMMISSIONS ========================
exports.getCommissions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-created_at' } = req.query;
  const conditions = ['fieldSalesOfficer_id = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [commissions, total] = await Promise.all([
    Commission.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Commission.count(whereClause, params),
  ]);

  const enriched = await Promise.all(commissions.map(async (c) => {
    const [customer, order, client] = await Promise.all([
      c.customer_id ? Customer.findById(c.customer_id) : null,
      c.order_id ? Order.findById(c.order_id) : null,
      c.client_id ? User.findById(c.client_id) : null,
    ]);
    return {
      ...c,
      customer: customer ? { id: customer.id, name: customer.name } : null,
      order: order ? { id: order.id, orderNumber: order.orderNumber, total: order.total } : null,
      client: client ? { id: client.id, name: client.name, company_name: client.company_name } : null,
    };
  }));

  res.status(200).json({ success: true, count: enriched.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: enriched });
});

exports.getCommissionStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [overview] = await pool.query(`
    SELECT status, COUNT(*) as count, COALESCE(SUM(commissionAmount), 0) as totalAmount
    FROM commissions WHERE fieldSalesOfficer_id = ? GROUP BY status
  `, [req.user.id]);

  const [monthly] = await pool.query(`
    SELECT YEAR(created_at) as year, MONTH(created_at) as month,
      COALESCE(SUM(commissionAmount), 0) as totalCommission, COUNT(*) as count
    FROM commissions WHERE fieldSalesOfficer_id = ?
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY year ASC, month ASC LIMIT 12
  `, [req.user.id]);

  res.status(200).json({ success: true, data: { overview, monthly } });
});

// ======================== TRACKING ========================
exports.getTracking = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, entityType, sort = '-created_at' } = req.query;
  const pool = getPool();
  const conditions = ['t.fieldSalesOfficer_id = ?'];
  const params = [req.user.id];

  if (entityType) { conditions.push('t.entityType = ?'); params.push(entityType); }
  if (search) { conditions.push('(t.event LIKE ? OR t.description LIKE ? OR t.trackingNumber LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [countResult] = await pool.query(`SELECT COUNT(*) as cnt FROM product_tracking t ${whereClause}`, params);
  const total = countResult[0].cnt;

  const [events] = await pool.query(
    `SELECT t.*, o.orderNumber as order_number, p.name as product_name, u.name as performer_name
     FROM product_tracking t
     LEFT JOIN orders o ON t.entityType = 'order' AND t.entityId = o.id
     LEFT JOIN products p ON t.entityType = 'product' AND t.entityId = p.id
     LEFT JOIN users u ON t.performedBy_id = u.id
     ${whereClause} ORDER BY t.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.status(200).json({ success: true, count: events.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: events });
});

// ======================== RETURNS / EXCHANGES / REFUNDS ========================
exports.getReturns = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, sort = '-created_at' } = req.query;
  const pool = getPool();

  const [custRows] = await pool.query('SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]);
  const fsoCustomerIds = custRows.map(r => r.id);

  if (!fsoCustomerIds.length) {
    return res.status(200).json({ success: true, count: 0, total: 0, totalPages: 0, currentPage: 1, data: [] });
  }

  const conditions = [`r.customer_id IN (${fsoCustomerIds.map(() => '?').join(',')})`];
  const params = [...fsoCustomerIds];
  if (status) { conditions.push('r.status = ?'); params.push(status); }
  if (search) { conditions.push('(r.returnNumber LIKE ? OR c.name LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [countResult] = await pool.query(`SELECT COUNT(*) as cnt FROM return_requests r LEFT JOIN customers c ON r.customer_id = c.id WHERE ${whereClause}`, params);
  const total = countResult[0].cnt;

  const [returns] = await pool.query(
    `SELECT r.*, c.name as customer_name, o.orderNumber as order_number
     FROM return_requests r
     LEFT JOIN customers c ON r.customer_id = c.id
     LEFT JOIN orders o ON r.order_id = o.id
     WHERE ${whereClause} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.status(200).json({ success: true, count: returns.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: returns });
});

exports.getExchanges = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-created_at' } = req.query;
  const pool = getPool();

  const [custRows] = await pool.query('SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]);
  const fsoCustomerIds = custRows.map(r => r.id);

  if (!fsoCustomerIds.length) {
    return res.status(200).json({ success: true, count: 0, total: 0, totalPages: 0, currentPage: 1, data: [] });
  }

  const conditions = [`rr.customer_id IN (${fsoCustomerIds.map(() => '?').join(',')})`];
  const params = [...fsoCustomerIds];
  if (status) { conditions.push('e.exchange_status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [countResult] = await pool.query(`SELECT COUNT(*) as cnt FROM exchanges e JOIN return_requests rr ON e.return_request_id = rr.id WHERE ${whereClause}`, params);
  const total = countResult[0].cnt;

  const [exchanges] = await pool.query(
    `SELECT e.*, rr.returnNumber as return_number, rr.customer_id, c.name as customer_name
     FROM exchanges e
     JOIN return_requests rr ON e.return_request_id = rr.id
     LEFT JOIN customers c ON rr.customer_id = c.id
     WHERE ${whereClause} ORDER BY e.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.status(200).json({ success: true, count: exchanges.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: exchanges });
});

exports.getRefunds = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-created_at' } = req.query;
  const pool = getPool();

  const [custRows] = await pool.query('SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]);
  const fsoCustomerIds = custRows.map(r => r.id);

  if (!fsoCustomerIds.length) {
    return res.status(200).json({ success: true, count: 0, total: 0, totalPages: 0, currentPage: 1, data: [] });
  }

  const conditions = [`rf.customer_id IN (${fsoCustomerIds.map(() => '?').join(',')})`];
  const params = [...fsoCustomerIds];
  if (status) { conditions.push('rf.refund_status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [countResult] = await pool.query(`SELECT COUNT(*) as cnt FROM refunds rf WHERE ${whereClause}`, params);
  const total = countResult[0].cnt;

  const [refunds] = await pool.query(
    `SELECT rf.*, rf.refund_status as status, c.name as customer_name, o.orderNumber as order_number, rr.returnNumber as return_number
     FROM refunds rf
     LEFT JOIN customers c ON rf.customer_id = c.id
     LEFT JOIN orders o ON rf.order_id = o.id
     LEFT JOIN return_requests rr ON rf.return_request_id = rr.id
     WHERE ${whereClause} ORDER BY rf.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.status(200).json({ success: true, count: refunds.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: refunds });
});

// ======================== REPORTS ========================
exports.getReport = asyncHandler(async (req, res, next) => {
  const fsoId = req.user.id;
  const pool = getPool();
  const { startDate, endDate } = req.query;

  let dateFilter = '';
  const dateParams = [];
  if (startDate) { dateFilter += ' AND o.created_at >= ?'; dateParams.push(startDate); }
  if (endDate) { dateFilter += ' AND o.created_at <= ?'; dateParams.push(endDate + ' 23:59:59'); }

  const [overview] = await pool.query(`
    SELECT
      COUNT(*) as totalOrders,
      COALESCE(SUM(total), 0) as totalRevenue,
      COALESCE(AVG(total), 0) as avgOrderValue,
      SUM(CASE WHEN status = 'delivered' OR status = 'completed' THEN 1 ELSE 0 END) as deliveredOrders,
      SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelledOrders,
      SUM(CASE WHEN status NOT IN ('delivered','completed','cancelled') THEN 1 ELSE 0 END) as activeOrders,
      SUM(CASE WHEN paymentStatus = 'paid' THEN 1 ELSE 0 END) as paidOrders
    FROM orders o WHERE o.fieldSalesOfficer_id = ? ${dateFilter}
  `, [fsoId, ...dateParams]);

  const [customerStats] = await pool.query(`
    SELECT COUNT(*) as totalCustomers, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as activeCustomers
    FROM customers WHERE fieldSalesOfficer_id = ?
  `, [fsoId]);

  const [commissionStats] = await pool.query(`
    SELECT
      COALESCE(SUM(commissionAmount), 0) as totalEarned,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN commissionAmount ELSE 0 END), 0) as pendingAmount,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN commissionAmount ELSE 0 END), 0) as paidAmount,
      COALESCE(SUM(CASE WHEN status = 'approved' THEN commissionAmount ELSE 0 END), 0) as approvedAmount
    FROM commissions WHERE fieldSalesOfficer_id = ?
  `, [fsoId]);

  const [monthly] = await pool.query(`
    SELECT YEAR(o.created_at) as year, MONTH(o.created_at) as month,
      COUNT(*) as orders, COALESCE(SUM(o.total), 0) as revenue
    FROM orders o WHERE o.fieldSalesOfficer_id = ? ${dateFilter}
    GROUP BY YEAR(o.created_at), MONTH(o.created_at)
    ORDER BY year ASC, month ASC LIMIT 12
  `, [fsoId, ...dateParams]);

  const [byStatus] = await pool.query(`
    SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as total
    FROM orders o WHERE o.fieldSalesOfficer_id = ? ${dateFilter}
    GROUP BY status
  `, [fsoId, ...dateParams]);

  const [topProducts] = await pool.query(`
    SELECT oi.product_id as productId, p.name as product_name, p.sku as product_sku,
      SUM(oi.quantity) as totalSold, SUM(oi.quantity * oi.price) as totalRevenue
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE o.fieldSalesOfficer_id = ? ${dateFilter}
    GROUP BY oi.product_id, p.name, p.sku
    ORDER BY totalRevenue DESC LIMIT 10
  `, [fsoId, ...dateParams]);

  const [recentOrders] = await pool.query(`
    SELECT o.id, o.orderNumber, o.total, o.status, o.paymentStatus, o.paymentMethod, o.created_at,
      c.name as customer_name
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    WHERE o.fieldSalesOfficer_id = ? ${dateFilter}
    ORDER BY o.created_at DESC LIMIT 5
  `, [fsoId, ...dateParams]);

  const [commissionByStatus] = await pool.query(`
    SELECT status, COUNT(*) as count, COALESCE(SUM(commissionAmount), 0) as totalAmount
    FROM commissions WHERE fieldSalesOfficer_id = ?
    GROUP BY status
  `, [fsoId]);

  res.status(200).json({
    success: true,
    data: {
      overview: overview[0] || { totalOrders: 0, totalRevenue: 0, avgOrderValue: 0, deliveredOrders: 0, cancelledOrders: 0, activeOrders: 0, paidOrders: 0 },
      customers: customerStats[0] || { totalCustomers: 0, activeCustomers: 0 },
      commissions: commissionStats[0] || { totalEarned: 0, pendingAmount: 0, paidAmount: 0, approvedAmount: 0 },
      monthly: monthly || [],
      byStatus: byStatus || [],
      topProducts: topProducts || [],
      recentOrders: recentOrders || [],
      commissionByStatus: commissionByStatus || [],
    },
  });
});

exports.getReturnsStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [custRows] = await pool.query('SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]);
  const fsoCustomerIds = custRows.map(r => r.id);

  if (!fsoCustomerIds.length) {
    return res.status(200).json({ success: true, data: { totalReturns: 0, pendingReturns: 0, totalExchanges: 0, pendingExchanges: 0, totalRefunds: 0, pendingRefunds: 0 } });
  }

  const idPlaceholders = fsoCustomerIds.map(() => '?').join(',');

  const [retStats] = await pool.query(`SELECT COUNT(*) as total, SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending FROM return_requests WHERE customer_id IN (${idPlaceholders})`, fsoCustomerIds);
  const [excStats] = await pool.query(`SELECT COUNT(*) as total, SUM(CASE WHEN e.exchange_status = 'pending' THEN 1 ELSE 0 END) as pending FROM exchanges e JOIN return_requests rr ON e.return_request_id = rr.id WHERE rr.customer_id IN (${idPlaceholders})`, fsoCustomerIds);
  const [refStats] = await pool.query(`SELECT COUNT(*) as total, SUM(CASE WHEN refund_status = 'pending' THEN 1 ELSE 0 END) as pending FROM refunds WHERE customer_id IN (${idPlaceholders})`, fsoCustomerIds);

  res.status(200).json({
    success: true,
    data: {
      totalReturns: retStats[0].total || 0, pendingReturns: retStats[0].pending || 0,
      totalExchanges: excStats[0].total || 0, pendingExchanges: excStats[0].pending || 0,
      totalRefunds: refStats[0].total || 0, pendingRefunds: refStats[0].pending || 0,
    },
  });
});
