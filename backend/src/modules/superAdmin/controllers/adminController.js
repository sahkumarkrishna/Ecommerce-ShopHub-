const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const User = require('../../../models/User');
const Product = require('../../../models/Product');
const Order = require('../../../models/Order');
const Customer = require('../../../models/Customer');
const Commission = require('../../../models/Commission');
const Payment = require('../../../models/Payment');
const PlatformSettings = require('../../../models/PlatformSettings');
const Notification = require('../../../models/Notification');
const { getPool } = require('../../../config/db');

function convertSort(sort) {
  if (!sort) return 'created_at DESC';
  const fieldMap = { createdAt: 'created_at', updatedAt: 'updated_at' };
  return sort
    .split(',')
    .map((part) => {
      const desc = part.startsWith('-');
      const field = desc ? part.slice(1) : part;
      return `${fieldMap[field] || field} ${desc ? 'DESC' : 'ASC'}`;
    })
    .join(', ');
}

function cleanRow(row, ...keys) {
  const copy = { ...row };
  keys.forEach((k) => delete copy[k]);
  return copy;
}

exports.getUsers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, role, status, sort = '-createdAt' } = req.query;

  const query = {};
  if (search) {
    query.$or = [
      { name: { $regex: search } },
      { email: { $regex: search } },
      { phone: { $regex: search } },
    ];
  }
  if (role) query.role = role;
  if (status === 'active') query.isActive = true;
  if (status === 'inactive') query.isActive = false;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(query, {
      orderBy: convertSort(sort),
      limit: limitNum,
      offset,
      select: 'id, name, email, phone, role, isActive, commissionRate, department, employeeId, company_name, created_at',
    }),
    User.count(query),
  ]);

  res.status(200).json({
    success: true,
    count: users.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: users,
  });
});

exports.getUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }
  const { password, ...data } = user;
  res.status(200).json({ success: true, data });
});

exports.updateUser = asyncHandler(async (req, res, next) => {
  const { role, isActive, commissionRate, name, email, phone, department, employeeId, company } = req.body;

  if (['admin', 'super_admin'].includes(role) && req.user.role !== 'super_admin') {
    return next(new ErrorResponse('Only super admin can assign admin roles', 403));
  }

  const updates = {};
  if (role !== undefined) updates.role = role;
  if (isActive !== undefined) updates.isActive = isActive;
  if (commissionRate !== undefined) updates.commissionRate = commissionRate;
  if (name !== undefined) updates.name = name;
  if (email !== undefined) updates.email = email;
  if (phone !== undefined) updates.phone = phone;
  if (department !== undefined) updates.department = department;
  if (employeeId !== undefined) updates.employeeId = employeeId;
  if (company !== undefined) updates.company_name = company;

  if (email || phone) {
    const conditions = [];
    const params = [];
    if (email) { conditions.push('`email` = ?'); params.push(email); }
    if (phone) { conditions.push('`phone` = ?'); params.push(phone); }
    params.push(req.params.id);
    const existing = await User.findOne(
      `(${conditions.join(' OR ')}) AND \`id\` != ?`,
      params
    );
    if (existing) {
      return next(new ErrorResponse('Email or phone already in use', 400));
    }
  }

  const user = await User.update(req.params.id, updates);
  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }
  const { password, ...data } = user;
  res.status(200).json({ success: true, data });
});

exports.deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }
  if (user.role === 'super_admin') {
    return next(new ErrorResponse('Cannot delete super admin', 400));
  }

  const [orderCount, productCount, commissionCount] = await Promise.all([
    Order.count({ $or: [{ client_id: user.id }, { fieldSalesOfficer_id: user.id }] }),
    Product.count({ owner_id: user.id }),
    Commission.count({ $or: [{ fieldSalesOfficer_id: user.id }, { client_id: user.id }] }),
  ]);

  if (orderCount > 0 || productCount > 0 || commissionCount > 0) {
    const refs = [];
    if (orderCount > 0) refs.push(`${orderCount} order(s)`);
    if (productCount > 0) refs.push(`${productCount} product(s)`);
    if (commissionCount > 0) refs.push(`${commissionCount} commission(s)`);
    return next(new ErrorResponse(`Cannot delete user with existing references: ${refs.join(', ')}`, 400));
  }

  await User.delete(req.params.id);
  res.status(200).json({ success: true, message: 'User deleted' });
});

exports.getProducts = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, status, approval_status, category, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = convertSort(sort);

  let where = '1=1';
  const params = [];
  if (search) { where += ' AND (p.name LIKE ? OR p.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  if (status) { where += ' AND p.status = ?'; params.push(status); }
  if (approval_status) { where += ' AND p.approval_status = ?'; params.push(approval_status); }
  if (category) { where += ' AND p.category = ?'; params.push(category); }

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM products p WHERE ${where}`, [...params]);

  params.push(limitNum, offset);
  const [products] = await pool.query(
    `SELECT p.*, u.name AS owner_name, u.email AS owner_email, u.company_name AS owner_company
     FROM products p LEFT JOIN users u ON p.owner_id = u.id
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    params
  );

  const data = products.map(({ owner_name, owner_email, owner_company, ...rest }) => ({
    ...rest,
    owner: { name: owner_name, email: owner_email, company: owner_company },
  }));

  res.status(200).json({
    success: true, count: data.length, total,
    totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data,
  });
});

exports.updateProductStatus = asyncHandler(async (req, res, next) => {
  const { status, reason } = req.body;
  if (!['active', 'inactive', 'archived'].includes(status)) {
    return next(new ErrorResponse('Invalid status', 400));
  }

  const product = await Product.update(req.params.id, { status });
  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  await Notification.create({
    recipient_id: product.owner_id,
    sender_id: req.user.id,
    type: status === 'active' ? 'product_approved' : 'product_rejected',
    title: status === 'active' ? 'Product Approved' : 'Product Rejected',
    message: status === 'active'
      ? `Your product "${product.name}" has been approved.`
      : `Your product "${product.name}" has been rejected. ${reason || ''}`,
    data: { productId: product.id },
  });

  res.status(200).json({ success: true, data: product });
});

exports.approveProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) return next(new ErrorResponse('Product not found', 404));

  if (product.approval_status === 'approved') {
    return next(new ErrorResponse('Product is already approved', 400));
  }

  const updated = await Product.update(req.params.id, {
    approval_status: 'approved',
    status: 'active',
    approved_by: req.user.id,
    approved_at: new Date(),
    approval_note: null,
  });

  await Notification.create({
    recipient_id: product.owner_id,
    sender_id: req.user.id,
    type: 'product_approved',
    title: 'Product Approved',
    message: `Your product "${product.name}" has been approved and is now live on the store.`,
    data: { productId: product.id },
  });

  res.status(200).json({ success: true, data: updated });
});

exports.rejectProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) return next(new ErrorResponse('Product not found', 404));

  if (product.approval_status === 'rejected') {
    return next(new ErrorResponse('Product is already rejected', 400));
  }

  const note = req.body.reason || 'No reason provided';
  const updated = await Product.update(req.params.id, {
    approval_status: 'rejected',
    approval_note: note,
    approved_by: req.user.id,
    approved_at: new Date(),
  });

  await Notification.create({
    recipient_id: product.owner_id,
    sender_id: req.user.id,
    type: 'product_rejected',
    title: 'Product Rejected',
    message: `Your product "${product.name}" has been rejected. Reason: ${note}`,
    data: { productId: product.id },
  });

  res.status(200).json({ success: true, data: updated });
});

exports.pendingProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) return next(new ErrorResponse('Product not found', 404));

  if (product.approval_status === 'pending') {
    return res.status(200).json({ success: true, data: product });
  }

  const updated = await Product.update(req.params.id, {
    approval_status: 'pending',
    approval_note: null,
    approved_by: req.user.id,
    approved_at: new Date(),
  });

  await Notification.create({
    recipient_id: product.owner_id,
    sender_id: req.user.id,
    type: 'system',
    title: 'Product Set to Pending',
    message: `Your product "${product.name}" has been set back to pending review.`,
    data: { productId: product.id },
  });

  res.status(200).json({ success: true, data: updated });
});

exports.getOrderStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [[stats]] = await pool.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(total), 0) AS totalRevenue,
      COALESCE(SUM(CASE WHEN paymentStatus = 'paid' THEN total ELSE 0 END), 0) AS paidRevenue,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending,
      COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS confirmed,
      COUNT(CASE WHEN status = 'processing' THEN 1 END) AS processing,
      COUNT(CASE WHEN status = 'packed' THEN 1 END) AS packed,
      COUNT(CASE WHEN status = 'shipped' THEN 1 END) AS shipped,
      COUNT(CASE WHEN status = 'out_for_delivery' THEN 1 END) AS outForDelivery,
      COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered,
      COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed,
      COUNT(CASE WHEN status = 'cancelled' THEN 1 END) AS cancelled,
      COUNT(CASE WHEN status = 'returned' THEN 1 END) AS returned,
      COUNT(CASE WHEN status = 'refunded' THEN 1 END) AS refunded,
      COUNT(CASE WHEN paymentStatus = 'paid' THEN 1 END) AS paid,
      COUNT(CASE WHEN paymentStatus = 'pending' THEN 1 END) AS paymentPending,
      COUNT(CASE WHEN paymentStatus = 'partial' THEN 1 END) AS paymentPartial,
      COUNT(CASE WHEN paymentStatus = 'failed' THEN 1 END) AS paymentFailed
    FROM orders
  `);
  res.status(200).json({ success: true, data: stats });
});

exports.getOrders = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, paymentStatus, search, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = convertSort(sort);

  let where = '1=1';
  const params = [];
  if (status) { where += ' AND o.status = ?'; params.push(status); }
  if (paymentStatus) { where += ' AND o.paymentStatus = ?'; params.push(paymentStatus); }
  if (search) { where += ' AND (o.orderNumber LIKE ? OR c.name LIKE ? OR c.email LIKE ? OR o.customer_id = ?)'; const sVal = `%${search}%`; const nVal = parseInt(search, 10) || 0; params.push(sVal, sVal, sVal, nVal); }

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM orders o LEFT JOIN customers c ON o.customer_id = c.id WHERE ${where}`, [...params]);

  params.push(limitNum, offset);
  const [orders] = await pool.query(
    `SELECT o.*,
      c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.companyName AS customer_companyName,
      cl.name AS client_name, cl.email AS client_email, cl.company_name AS client_company,
      fso.name AS fso_name, fso.email AS fso_email, fso.employeeId AS fso_employeeId
     FROM orders o
     LEFT JOIN customers c ON o.customer_id = c.id
     LEFT JOIN users cl ON o.client_id = cl.id
     LEFT JOIN users fso ON o.fieldSalesOfficer_id = fso.id
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    params
  );

  const data = orders.map((o) => ({
    ...cleanRow(o, 'customer_name', 'customer_phone', 'customer_email', 'customer_companyName',
      'client_name', 'client_email', 'client_company',
      'fso_name', 'fso_email', 'fso_employeeId'),
    customer: o.customer_name != null
      ? { id: o.customer_id, name: o.customer_name, phone: o.customer_phone, email: o.customer_email, companyName: o.customer_companyName }
      : null,
    client: o.client_name != null
      ? { id: o.client_id, name: o.client_name, email: o.client_email, company: o.client_company }
      : null,
    fieldSalesOfficer: o.fso_name != null
      ? { name: o.fso_name, email: o.fso_email, employeeId: o.fso_employeeId }
      : null,
  }));

  res.status(200).json({
    success: true, count: data.length, total,
    totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data,
  });
});

exports.getPayments = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, method, search, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = convertSort(sort);

  let where = '1=1';
  const params = [];
  if (status) { where += ' AND p.status = ?'; params.push(status); }
  if (method) { where += ' AND p.method = ?'; params.push(method); }
  if (search) { where += ' AND (u.name LIKE ? OR u.email LIKE ? OR o.orderNumber LIKE ? OR p.method LIKE ? OR cl.name LIKE ? OR cl.email LIKE ? OR cl2.name LIKE ? OR cl2.email LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }

  const [[{ total }]] = await pool.query(`SELECT COUNT(DISTINCT p.id) as total FROM payments p LEFT JOIN orders o ON p.order_id = o.id LEFT JOIN users u ON p.user_id = u.id LEFT JOIN customers cu ON o.customer_id = cu.id LEFT JOIN users cl ON p.client_id = cl.id LEFT JOIN users cl2 ON cu.client_id = cl2.id WHERE ${where}`, [...params]);

  params.push(limitNum, offset);
  const [payments] = await pool.query(
    `SELECT p.*,
      o.orderNumber AS order_orderNumber, o.total AS order_total, o.paymentStatus AS order_paymentStatus, o.status AS order_status,
      u.name AS user_name, u.email AS user_email,
      cu.name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email,
      COALESCE(cl.name, cl2.name) AS client_name,
      COALESCE(cl.email, cl2.email) AS client_email,
      COALESCE(cl.company_name, cl2.company_name) AS client_company,
      COALESCE(p.client_id, cu.client_id, 0) AS resolved_client_id
     FROM payments p
     LEFT JOIN orders o ON p.order_id = o.id
     LEFT JOIN users u ON p.user_id = u.id
     LEFT JOIN customers cu ON o.customer_id = cu.id
     LEFT JOIN users cl ON p.client_id = cl.id
     LEFT JOIN users cl2 ON cu.client_id = cl2.id
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    params
  );

  const paymentIds = payments.map(p => p.id);
  let orderItemsMap = {};
  if (paymentIds.length > 0) {
    const [items] = await pool.query(
      `SELECT oi.order_id, oi.product_id, oi.name AS product_name, oi.quantity, oi.price
       FROM order_items oi
       INNER JOIN payments p ON oi.order_id = p.order_id
       WHERE p.id IN (${paymentIds.map(() => '?').join(',')})`,
      paymentIds
    );
    for (const item of items) {
      if (!orderItemsMap[item.order_id]) orderItemsMap[item.order_id] = [];
      orderItemsMap[item.order_id].push({ product_id: item.product_id, product_name: item.product_name, quantity: item.quantity, price: item.price });
    }
  }

  const data = payments.map((pay) => ({
    ...cleanRow(pay, 'order_orderNumber', 'order_total', 'order_paymentStatus', 'order_status', 'user_name', 'user_email', 'customer_name', 'customer_phone', 'customer_email',
      'client_name', 'client_email', 'client_company', 'resolved_client_id'),
    order: pay.order_orderNumber != null ? { orderNumber: pay.order_orderNumber, total: pay.order_total, paymentStatus: pay.order_paymentStatus, status: pay.order_status } : null,
    user: pay.user_name != null ? { name: pay.user_name, email: pay.user_email } : null,
    customer: pay.customer_name != null ? { name: pay.customer_name, phone: pay.customer_phone, email: pay.customer_email } : null,
    owner: pay.client_name != null ? { name: pay.client_name, email: pay.client_email, company: pay.client_company } : null,
    owner_id: pay.resolved_client_id || pay.client_id || 0,
    orderItems: orderItemsMap[pay.order_id] || [],
  }));

  res.status(200).json({
    success: true, count: data.length, total,
    totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data,
  });
});

exports.getDashboard = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const now = new Date();
  const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 10);

  const [
    [totalUsersRow], [totalClientsRow], [totalFSOsRow], [totalProductsRow],
    [totalOrdersRow], [totalRevenueRow], [monthlyOrdersRow], [monthlyRevenueRow],
    [lastMonthOrdersRow], [lastMonthRevenueRow], [recentOrdersRows],
    [pendingCommissionsRow], [ordersByStatusRows], [usersByRoleRows],
    [codPaymentsRow], [cardPaymentsRow],
    [totalPaymentsRow], [cancelledTotalRow], [totalCODAllRow], [totalCardAllRow],
  ] = await Promise.all([
    pool.query('SELECT COUNT(*) as count FROM users'),
    pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'client'"),
    pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'field_sales_officer'"),
    pool.query("SELECT COUNT(*) as count FROM products WHERE status = 'active'"),
    pool.query('SELECT COUNT(*) as count FROM orders'),
    pool.query('SELECT COALESCE(SUM(total), 0) as total FROM orders'),
    pool.query('SELECT COUNT(*) as count FROM orders WHERE created_at >= ?', [startOfMonth]),
    pool.query('SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE created_at >= ?', [startOfMonth]),
    pool.query('SELECT COUNT(*) as count FROM orders WHERE created_at >= ? AND created_at < ?', [startOfLastMonth, startOfMonth]),
    pool.query('SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE created_at >= ? AND created_at < ?', [startOfLastMonth, startOfMonth]),
    pool.query(
      `SELECT o.*,
        cu.name AS customer_name,
        cl.name AS client_name, cl.company_name AS client_company
       FROM orders o
       LEFT JOIN customers cu ON o.customer_id = cu.id
       LEFT JOIN users cl ON o.client_id = cl.id
       ORDER BY o.created_at DESC LIMIT 10`
    ),
    pool.query("SELECT COUNT(*) as count FROM commissions WHERE status = 'pending'"),
    pool.query('SELECT status, COUNT(*) as count FROM orders GROUP BY status'),
    pool.query('SELECT role, COUNT(*) as count FROM users GROUP BY role'),
    pool.query("SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM payments WHERE method = 'cash_on_delivery' AND status = 'pending'"),
    pool.query("SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM payments WHERE method = 'card' AND status = 'completed'"),
    pool.query("SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed'"),
    pool.query("SELECT COALESCE(SUM(o.total), 0) as total FROM orders o WHERE o.status = 'cancelled'"),
    pool.query("SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM payments WHERE method = 'cash_on_delivery'"),
    pool.query("SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM payments WHERE method = 'card'"),
  ]);

  const recentOrders = recentOrdersRows.map((o) => ({
    ...cleanRow(o, 'customer_name', 'client_name', 'client_company'),
    customer: o.customer_name != null ? { name: o.customer_name } : null,
    client: o.client_name != null ? { name: o.client_name, company: o.client_company } : null,
  }));

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalUsers: totalUsersRow[0].count,
        totalClients: totalClientsRow[0].count,
        totalFSOs: totalFSOsRow[0].count,
        totalProducts: totalProductsRow[0].count,
        totalOrders: totalOrdersRow[0].count,
        totalRevenue: totalRevenueRow[0].total,
        pendingCommissions: pendingCommissionsRow[0].count,
        codPayments: { count: codPaymentsRow[0].count, total: codPaymentsRow[0].total },
        cardPayments: { count: cardPaymentsRow[0].count, total: cardPaymentsRow[0].total },
        totalPayments: { count: totalPaymentsRow[0].count, total: totalPaymentsRow[0].total },
        cancelledTotal: cancelledTotalRow[0].total,
        totalCODAll: { count: totalCODAllRow[0].count, total: totalCODAllRow[0].total },
        totalCardAll: { count: totalCardAllRow[0].count, total: totalCardAllRow[0].total },
      },
      monthly: {
        orders: monthlyOrdersRow[0].count,
        revenue: monthlyRevenueRow[0].total,
        lastMonthOrders: lastMonthOrdersRow[0].count,
        lastMonthRevenue: lastMonthRevenueRow[0].total,
      },
      recentOrders,
      ordersByStatus: ordersByStatusRows,
      usersByRole: usersByRoleRows,
    },
  });
});

exports.getSettings = asyncHandler(async (req, res, next) => {
  let settings = await PlatformSettings.get();
  if (!settings) {
    settings = await PlatformSettings.create({});
  }
  res.status(200).json({ success: true, data: settings });
});

exports.updateSettings = asyncHandler(async (req, res, next) => {
  const existing = await PlatformSettings.get();
  let settings;
  if (existing) {
    settings = await PlatformSettings.update(existing.id, { ...req.body, updatedBy: req.user.id });
  } else {
    settings = await PlatformSettings.create({ ...req.body, updatedBy: req.user.id });
  }
  res.status(200).json({ success: true, data: settings });
});

exports.createUser = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone, role, company, employeeId, department, commissionRate } = req.body;

  if (!name || !email || !password) {
    return next(new ErrorResponse('Name, email, and password are required', 400));
  }

  if (['admin', 'super_admin'].includes(role) && req.user.role !== 'super_admin') {
    return next(new ErrorResponse('Only super admin can create admin accounts', 403));
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new ErrorResponse('Email already registered', 400));
  }

  const user = await User.create({
    name, email, password, phone,
    role: role || 'client',
    company, employeeId, department,
    commissionRate: commissionRate || 0,
  });

  res.status(201).json({ success: true, data: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

exports.getCommissions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, fso, client, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = convertSort(sort);

  let where = '1=1';
  const params = [];
  if (status) { where += ' AND cm.status = ?'; params.push(status); }
  if (fso) { where += ' AND cm.fieldSalesOfficer_id = ?'; params.push(fso); }
  if (client) { where += ' AND cm.client_id = ?'; params.push(client); }

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM commissions cm WHERE ${where}`, [...params]);

  params.push(limitNum, offset);
  const [commissions] = await pool.query(
    `SELECT cm.*,
      fso.name AS fso_name, fso.email AS fso_email, fso.employeeId AS fso_employeeId,
      cl.name AS client_name, cl.email AS client_email, cl.company_name AS client_company,
      o.orderNumber AS order_orderNumber, o.total AS order_total,
      cu.name AS customer_name, cu.phone AS customer_phone
     FROM commissions cm
     LEFT JOIN users fso ON cm.fieldSalesOfficer_id = fso.id
     LEFT JOIN users cl ON cm.client_id = cl.id
     LEFT JOIN orders o ON cm.order_id = o.id
     LEFT JOIN customers cu ON cm.customer_id = cu.id
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    params
  );

  const data = commissions.map((cm) => ({
    ...cleanRow(cm, 'fso_name', 'fso_email', 'fso_employeeId', 'client_name', 'client_email', 'client_company',
      'order_orderNumber', 'order_total', 'customer_name', 'customer_phone'),
    fieldSalesOfficer: cm.fso_name != null ? { name: cm.fso_name, email: cm.fso_email, employeeId: cm.fso_employeeId } : null,
    client: cm.client_name != null ? { name: cm.client_name, email: cm.client_email, company: cm.client_company } : null,
    order: cm.order_orderNumber != null ? { orderNumber: cm.order_orderNumber, total: cm.order_total } : null,
    customer: cm.customer_name != null ? { name: cm.customer_name, phone: cm.customer_phone } : null,
  }));

  res.status(200).json({
    success: true, count: data.length, total,
    totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data,
  });
});

exports.getCommission = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT cm.*,
      fso.name AS fso_name, fso.email AS fso_email, fso.employeeId AS fso_employeeId,
      cl.name AS client_name, cl.email AS client_email, cl.company_name AS client_company,
      o.orderNumber AS order_orderNumber, o.total AS order_total, o.items AS order_items,
      cu.name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email
     FROM commissions cm
     LEFT JOIN users fso ON cm.fieldSalesOfficer_id = fso.id
     LEFT JOIN users cl ON cm.client_id = cl.id
     LEFT JOIN orders o ON cm.order_id = o.id
     LEFT JOIN customers cu ON cm.customer_id = cu.id
     WHERE cm.id = ?`,
    [req.params.id]
  );

  if (!rows[0]) return next(new ErrorResponse('Commission not found', 404));

  const cm = rows[0];
  const data = {
    ...cleanRow(cm, 'fso_name', 'fso_email', 'fso_employeeId', 'client_name', 'client_email', 'client_company',
      'order_orderNumber', 'order_total', 'order_items', 'customer_name', 'customer_phone', 'customer_email'),
    fieldSalesOfficer: cm.fso_name != null ? { name: cm.fso_name, email: cm.fso_email, employeeId: cm.fso_employeeId } : null,
    client: cm.client_name != null ? { name: cm.client_name, email: cm.client_email, company: cm.client_company } : null,
    order: cm.order_orderNumber != null ? { orderNumber: cm.order_orderNumber, total: cm.order_total, items: cm.order_items } : null,
    customer: cm.customer_name != null ? { name: cm.customer_name, phone: cm.customer_phone, email: cm.customer_email } : null,
  };

  res.status(200).json({ success: true, data });
});

exports.approveCommission = asyncHandler(async (req, res, next) => {
  const commission = await Commission.findById(req.params.id);
  if (!commission) return next(new ErrorResponse('Commission not found', 404));
  if (commission.status !== 'pending') {
    return next(new ErrorResponse('Only pending commissions can be approved', 400));
  }

  const updated = await Commission.update(req.params.id, {
    status: 'approved',
    approvedBy_id: req.user.id,
    approvedAt: new Date(),
    notes: req.body.notes || commission.notes,
  });

  await Notification.create({
    recipient_id: commission.fieldSalesOfficer_id,
    sender_id: req.user.id,
    type: 'commission_approved',
    title: 'Commission Approved',
    message: `Your commission of ₹${commission.commissionAmount} has been approved.`,
    data: { commissionId: commission.id },
  });

  res.status(200).json({ success: true, data: updated });
});

exports.rejectCommission = asyncHandler(async (req, res, next) => {
  const commission = await Commission.findById(req.params.id);
  if (!commission) return next(new ErrorResponse('Commission not found', 404));
  if (commission.status !== 'pending') {
    return next(new ErrorResponse('Only pending commissions can be rejected', 400));
  }

  const rejectionReason = req.body.reason || 'No reason provided';
  const updated = await Commission.update(req.params.id, {
    status: 'rejected',
    rejectionReason,
    approvedBy_id: req.user.id,
    approvedAt: new Date(),
  });

  await Notification.create({
    recipient_id: commission.fieldSalesOfficer_id,
    sender_id: req.user.id,
    type: 'commission_rejected',
    title: 'Commission Rejected',
    message: `Your commission of ₹${commission.commissionAmount} has been rejected. Reason: ${rejectionReason}`,
    data: { commissionId: commission.id },
  });

  res.status(200).json({ success: true, data: updated });
});

exports.payCommission = asyncHandler(async (req, res, next) => {
  const commission = await Commission.findById(req.params.id);
  if (!commission) return next(new ErrorResponse('Commission not found', 404));
  if (commission.status !== 'approved') {
    return next(new ErrorResponse('Only approved commissions can be marked as paid', 400));
  }

  const updated = await Commission.update(req.params.id, {
    status: 'paid',
    paidBy_id: req.user.id,
    paidAt: new Date(),
    paymentReference: req.body.paymentReference || '',
    paymentMethod: req.body.paymentMethod || 'bank_transfer',
  });

  await Notification.create({
    recipient_id: commission.fieldSalesOfficer_id,
    sender_id: req.user.id,
    type: 'commission_paid',
    title: 'Commission Paid',
    message: `Your commission of ₹${commission.commissionAmount} has been paid.`,
    data: { commissionId: commission.id },
  });

  res.status(200).json({ success: true, data: updated });
});

exports.getCustomers = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, status, type, tier, client, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = convertSort(sort);

  let where = '1=1';
  const params = [];
  if (search) { where += ' AND (cu.name LIKE ? OR cu.email LIKE ? OR cu.phone LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { where += ' AND cu.status = ?'; params.push(status); }
  if (type) { where += ' AND cu.type = ?'; params.push(type); }
  if (tier) { where += ' AND cu.tier = ?'; params.push(tier); }
  if (client) { where += ' AND cu.client_id = ?'; params.push(client); }

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM customers cu WHERE ${where}`, [...params]);

  params.push(limitNum, offset);
  const [customers] = await pool.query(
    `SELECT cu.*,
      cl.name AS client_name, cl.email AS client_email, cl.company_name AS client_company,
      fso.name AS fso_name, fso.email AS fso_email, fso.employeeId AS fso_employeeId,
      usr.avatar AS user_avatar, usr.dateOfBirth AS user_dateOfBirth, usr.gender AS user_gender,
      usr.savedPaymentMethods AS user_savedPaymentMethods, usr.id AS user_id
     FROM customers cu
     LEFT JOIN users cl ON cu.client_id = cl.id
     LEFT JOIN users fso ON cu.fieldSalesOfficer_id = fso.id
     LEFT JOIN users usr ON usr.email = cu.email AND usr.role = 'customer'
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    params
  );

  const data = customers.map((cu) => {
    let savedPaymentMethods = [];
    try { savedPaymentMethods = typeof cu.user_savedPaymentMethods === 'string' ? JSON.parse(cu.user_savedPaymentMethods) : (cu.user_savedPaymentMethods || []); } catch { savedPaymentMethods = []; }
    return {
      ...cleanRow(cu, 'client_name', 'client_email', 'client_company', 'fso_name', 'fso_email', 'fso_employeeId',
        'user_avatar', 'user_dateOfBirth', 'user_gender', 'user_savedPaymentMethods', 'user_id'),
      client: cu.client_name != null ? { name: cu.client_name, email: cu.client_email, company: cu.client_company } : null,
      fieldSalesOfficer: cu.fso_name != null ? { name: cu.fso_name, email: cu.fso_email, employeeId: cu.fso_employeeId } : null,
      avatar: cu.user_avatar || null,
      dateOfBirth: cu.user_dateOfBirth || null,
      gender: cu.user_gender || null,
      savedPaymentMethods,
      userId: cu.user_id || null,
    };
  });

  res.status(200).json({
    success: true, count: data.length, total,
    totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data,
  });
});

exports.getCustomer = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT cu.*,
      cl.name AS client_name, cl.email AS client_email, cl.company_name AS client_company,
      fso.name AS fso_name, fso.email AS fso_email, fso.employeeId AS fso_employeeId,
      usr.avatar AS user_avatar, usr.dateOfBirth AS user_dateOfBirth, usr.gender AS user_gender,
      usr.savedPaymentMethods AS user_savedPaymentMethods, usr.id AS user_id
     FROM customers cu
     LEFT JOIN users cl ON cu.client_id = cl.id
     LEFT JOIN users fso ON cu.fieldSalesOfficer_id = fso.id
     LEFT JOIN users usr ON usr.email = cu.email AND usr.role = 'customer'
     WHERE cu.id = ?`,
    [req.params.id]
  );

  if (!rows[0]) return next(new ErrorResponse('Customer not found', 404));

  const cu = rows[0];
  let savedPaymentMethods = [];
  try { savedPaymentMethods = typeof cu.user_savedPaymentMethods === 'string' ? JSON.parse(cu.user_savedPaymentMethods) : (cu.user_savedPaymentMethods || []); } catch { savedPaymentMethods = []; }

  const [addresses] = await pool.query(
    'SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY isDefault DESC, created_at DESC',
    [cu.id]
  );

  const data = {
    ...cleanRow(cu, 'client_name', 'client_email', 'client_company', 'fso_name', 'fso_email', 'fso_employeeId',
      'user_avatar', 'user_dateOfBirth', 'user_gender', 'user_savedPaymentMethods', 'user_id'),
    client: cu.client_name != null ? { name: cu.client_name, email: cu.client_email, company: cu.client_company } : null,
    fieldSalesOfficer: cu.fso_name != null ? { name: cu.fso_name, email: cu.fso_email, employeeId: cu.fso_employeeId } : null,
    avatar: cu.user_avatar || null,
    dateOfBirth: cu.user_dateOfBirth || null,
    gender: cu.user_gender || null,
    savedPaymentMethods,
    addresses,
    userId: cu.user_id || null,
  };

  res.status(200).json({ success: true, data });
});

exports.deleteCustomer = asyncHandler(async (req, res, next) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) return next(new ErrorResponse('Customer not found', 404));

  const orderCount = await Order.count({ customer_id: customer.id });
  if (orderCount > 0) {
    return next(new ErrorResponse('Cannot delete customer with existing orders', 400));
  }

  await Customer.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Customer deleted' });
});

exports.getNotifications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, type, isRead, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = convertSort(sort);

  let where = '1=1';
  const params = [];
  if (type) { where += ' AND n.type = ?'; params.push(type); }
  if (isRead !== undefined) { where += ' AND n.isRead = ?'; params.push(isRead === 'true' ? 1 : 0); }

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM notifications n WHERE ${where}`, [...params]);

  params.push(limitNum, offset);
  const [notifications] = await pool.query(
    `SELECT n.*,
      r.name AS recipient_name, r.email AS recipient_email, r.role AS recipient_role,
      s.name AS sender_name, s.email AS sender_email
     FROM notifications n
     LEFT JOIN users r ON n.recipient_id = r.id
     LEFT JOIN users s ON n.sender_id = s.id
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    params
  );

  const data = notifications.map((n) => ({
    ...cleanRow(n, 'recipient_name', 'recipient_email', 'recipient_role', 'sender_name', 'sender_email'),
    recipient: n.recipient_name != null ? { name: n.recipient_name, email: n.recipient_email, role: n.recipient_role } : null,
    sender: n.sender_name != null ? { name: n.sender_name, email: n.sender_email } : null,
  }));

  res.status(200).json({
    success: true, count: data.length, total,
    totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data,
  });
});

exports.sendNotification = asyncHandler(async (req, res, next) => {
  const { recipient, recipients, title, message, type = 'custom', data = {}, link } = req.body;

  if (!title || !message) {
    return next(new ErrorResponse('Title and message are required', 400));
  }

  const recipientIds = recipients || (recipient ? [recipient] : []);

  if (recipientIds.length === 0) {
    return next(new ErrorResponse('At least one recipient is required', 400));
  }

  const notifications = await Notification.createMany(
    recipientIds.map((id) => ({
      recipient_id: id,
      sender_id: req.user.id,
      title,
      message,
      type,
      data,
      link,
    }))
  );

  const filtered = notifications.filter(Boolean);
  res.status(201).json({ success: true, count: filtered.length, data: filtered });
});

exports.getCommissionStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();

  const [overview] = await pool.query(
    'SELECT status, COUNT(*) as count, SUM(commissionAmount) as totalAmount FROM commissions GROUP BY status'
  );

  const [byFSO] = await pool.query(
    `SELECT cm.fieldSalesOfficer_id AS _id,
      u.name AS fso_name, u.email AS fso_email, u.employeeId AS fso_employeeId,
      SUM(cm.commissionAmount) AS totalCommission,
      SUM(CASE WHEN cm.status = 'pending' THEN cm.commissionAmount ELSE 0 END) AS pendingCommission,
      SUM(CASE WHEN cm.status = 'paid' THEN cm.commissionAmount ELSE 0 END) AS paidCommission,
      COUNT(*) AS orderCount
     FROM commissions cm
     LEFT JOIN users u ON cm.fieldSalesOfficer_id = u.id
     GROUP BY cm.fieldSalesOfficer_id, u.name, u.email, u.employeeId
     ORDER BY totalCommission DESC
     LIMIT 20`
  );

  const [monthly] = await pool.query(
    `SELECT YEAR(created_at) AS year, MONTH(created_at) AS month,
      SUM(commissionAmount) AS totalCommission, COUNT(*) AS count
     FROM commissions
     GROUP BY YEAR(created_at), MONTH(created_at)
     ORDER BY year ASC, month ASC
     LIMIT 12`
  );

  res.status(200).json({
    success: true,
    data: { overview, byFSO, monthly },
  });
});

exports.getReports = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const { startDate, endDate } = req.query;

  let dateFilter = '1=1';
  const dateParams = [];
  if (startDate) { dateFilter += ' AND created_at >= ?'; dateParams.push(startDate); }
  if (endDate) { dateFilter += ' AND created_at <= ?'; dateParams.push(endDate); }

  let orderDateFilter = '1=1';
  const orderDateParams = [];
  if (startDate) { orderDateFilter += ' AND o.created_at >= ?'; orderDateParams.push(startDate); }
  if (endDate) { orderDateFilter += ' AND o.created_at <= ?'; orderDateParams.push(endDate); }

  let userDateFilter = '1=1';
  const userDateParams = [];
  if (startDate) { userDateFilter += ' AND created_at >= ?'; userDateParams.push(startDate); }
  if (endDate) { userDateFilter += ' AND created_at <= ?'; userDateParams.push(endDate); }

  const [
    [salesReport], [userGrowth], [topProducts], [topFSOs], [commissionReport], [revenueByCategory],
  ] = await Promise.all([
    pool.query(
      `SELECT YEAR(created_at) AS year, MONTH(created_at) AS month,
        COUNT(*) AS orders, SUM(total) AS revenue, AVG(total) AS avgOrderValue
       FROM orders WHERE ${dateFilter}
       GROUP BY YEAR(created_at), MONTH(created_at) ORDER BY year ASC, month ASC`,
      dateParams
    ),
    pool.query(
      `SELECT YEAR(created_at) AS year, MONTH(created_at) AS month, COUNT(*) AS count
       FROM users WHERE ${userDateFilter}
       GROUP BY YEAR(created_at), MONTH(created_at) ORDER BY year ASC, month ASC`,
      userDateParams
    ),
    pool.query(
      `SELECT oi.product_id AS _id, SUM(oi.quantity) AS totalSold,
        SUM(oi.price * oi.quantity) AS totalRevenue,
        p.name AS product_name, p.sku AS product_sku
       FROM order_items oi
       INNER JOIN orders o ON oi.order_id = o.id
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE ${orderDateFilter}
       GROUP BY oi.product_id, p.name, p.sku
       ORDER BY totalRevenue DESC LIMIT 10`,
      orderDateParams
    ),
    pool.query(
      `SELECT o.fieldSalesOfficer_id AS _id, COUNT(*) AS orders, SUM(o.total) AS revenue,
        u.name AS fso_name, u.email AS fso_email, u.employeeId AS fso_employeeId, u.company_name AS fso_company
       FROM orders o
       INNER JOIN users u ON o.fieldSalesOfficer_id = u.id
       WHERE ${orderDateFilter} AND o.fieldSalesOfficer_id IS NOT NULL
       GROUP BY o.fieldSalesOfficer_id, u.name, u.email, u.employeeId, u.company_name
       ORDER BY revenue DESC LIMIT 10`,
      orderDateParams
    ),
    pool.query(
      `SELECT status, COUNT(*) AS count, SUM(commissionAmount) AS totalAmount
       FROM commissions WHERE ${dateFilter}
       GROUP BY status`,
      dateParams
    ),
    pool.query(
      `SELECT p.category AS _id,
        SUM(oi.price * oi.quantity) AS revenue, COUNT(*) AS orders
       FROM order_items oi
       INNER JOIN orders o ON oi.order_id = o.id
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE ${orderDateFilter}
       GROUP BY p.category ORDER BY revenue DESC`,
      orderDateParams
    ),
  ]);

  res.status(200).json({
    success: true,
    data: { salesReport, userGrowth, topProducts, topFSOs, commissionReport, revenueByCategory },
  });
});

// ============================================================
// ORDER CANCEL (Super Admin)
// ============================================================

exports.cancelOrder = asyncHandler(async (req, res, next) => {
  const { reason } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return next(new ErrorResponse('Order not found', 404));
  if (['delivered', 'completed', 'cancelled', 'refunded'].includes(order.status)) {
    return next(new ErrorResponse('Cannot cancel order in current status', 400));
  }

  const pool = getPool();
  const items = await Order.getItems(order.id);
  for (const item of items) {
    const product = await Product.findById(item.product_id);
    if (product && product.trackInventory) {
      const qtyToRestore = item.quantity - (item.fulfilledQuantity || 0);
      if (qtyToRestore > 0) {
        await Product.updateStock(product.id, qtyToRestore);
        await Product.pool.query(
          'UPDATE products SET totalSold = GREATEST(totalSold - ?, 0), totalRevenue = GREATEST(totalRevenue - ?, 0) WHERE id = ?',
          [qtyToRestore, item.price * qtyToRestore, product.id]
        );
      }
    }
  }

  await Order.updateStatus(order.id, 'cancelled');
  await Order.update(order.id, { cancelReason: reason || 'Cancelled by super admin' });

  if (order.customer_id) {
    const customer = await Customer.findById(order.customer_id);
    if (customer) await Customer.updateStats(order.customer_id);
  }

  await pool.query("UPDATE payments SET status = 'failed' WHERE order_id = ? AND status IN ('pending', 'processing')", [order.id]);
  await pool.query("UPDATE commissions SET status = 'cancelled' WHERE order_id = ? AND status = 'pending'", [order.id]);

  const updatedOrder = await Order.findById(order.id);
  res.status(200).json({ success: true, message: 'Order cancelled successfully', data: updatedOrder });
});

// ============================================================
// PAYMENT REFUND (Super Admin)
// ============================================================

exports.refundPayment = asyncHandler(async (req, res, next) => {
  const { amount, reason, method } = req.body;
  const pool = getPool();

  const [rows] = await pool.query('SELECT * FROM payments WHERE id = ?', [req.params.id]);
  const payment = rows[0];
  if (!payment) return next(new ErrorResponse('Payment not found', 404));
  if (payment.status === 'refunded') return next(new ErrorResponse('Payment already refunded', 400));

  const refundAmount = Number(amount) || payment.amount;
  if (refundAmount > payment.amount) return next(new ErrorResponse('Refund amount exceeds payment amount', 400));

  const refundMethod = method || 'original_payment_method';
  await pool.query(
    `UPDATE payments SET status = 'refunded', refundAmount = ?, refundReason = ?, refundMethod = ?, refundedAt = NOW() WHERE id = ?`,
    [refundAmount, reason || 'Refunded by super admin', refundMethod, req.params.id]
  );

  if (payment.order_id) {
    await pool.query(
      "UPDATE orders SET paymentStatus = 'refunded', refundAmount = ?, refundedAt = NOW() WHERE id = ?",
      [refundAmount, payment.order_id]
    );
  }

  const [updated] = await pool.query('SELECT * FROM payments WHERE id = ?', [req.params.id]);
  res.status(200).json({ success: true, message: 'Payment refunded successfully', data: updated[0] });
});

// ============================================================
// UPDATE ORDER PAYMENT STATUS (Super Admin)
// ============================================================
exports.updateOrderPaymentStatus = asyncHandler(async (req, res, next) => {
  const { paymentStatus } = req.body;
  const pool = getPool();

  const allowed = ['pending', 'partial', 'paid', 'refunded', 'failed'];
  if (!paymentStatus || !allowed.includes(paymentStatus)) {
    return next(new ErrorResponse(`Invalid payment status. Allowed: ${allowed.join(', ')}`, 400));
  }

  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  const order = rows[0];
  if (!order) return next(new ErrorResponse('Order not found', 404));

  await pool.query('UPDATE orders SET paymentStatus = ?, updated_at = NOW() WHERE id = ?', [paymentStatus, req.params.id]);

  if (order.paymentStatus !== paymentStatus) {
    const orderToPayment = { pending: 'pending', partial: 'pending', paid: 'completed', refunded: 'refunded', failed: 'failed' };
    await pool.query(
      'UPDATE payments SET status = ?, updated_at = NOW() WHERE order_id = ?',
      [orderToPayment[paymentStatus] || paymentStatus, req.params.id]
    );
  }

  const [updated] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  res.status(200).json({ success: true, message: 'Payment status updated', data: updated[0] });
});

// ============================================================
// CREATE ORDER (Super Admin)
// ============================================================
exports.createOrder = asyncHandler(async (req, res, next) => {
  const { customer_id, items, shippingAddress, billingAddress, notes, internalNotes, discount = 0, discountType = 'fixed', shippingCost = 0, paymentMethod, fieldSalesOfficer, expectedDeliveryDate } = req.body;

  if (!customer_id) return next(new ErrorResponse('Customer ID is required', 400));
  if (!items || items.length === 0) return next(new ErrorResponse('Order must contain at least one item', 400));

  const customerDoc = await Customer.findById(customer_id);
  if (!customerDoc) return next(new ErrorResponse('Customer not found', 404));

  const processedItems = [];
  let subtotal = 0;
  for (const item of items) {
    const product = await Product.findById(item.product_id || item.product);
    if (!product) return next(new ErrorResponse(`Product ${item.product_id || item.product} not found`, 404));
    if (product.trackInventory && product.stock < item.quantity) return next(new ErrorResponse(`Insufficient stock for ${product.name} (available: ${product.stock})`, 400));

    const price = item.price || product.price;
    const taxRate = item.taxRate || product.taxRate || 0;
    const itemTotal = price * item.quantity;
    const taxAmount = (itemTotal * taxRate) / 100;
    processedItems.push({
      product_id: product.id, variant: item.variant || null, name: product.name, sku: product.sku,
      price, compareAtPrice: product.compareAtPrice, costPrice: product.costPrice,
      quantity: item.quantity, discount: item.discount || 0, taxRate, taxAmount,
      total: itemTotal + taxAmount,
    });
    subtotal += itemTotal;
  }

  let discountAmount = discount;
  if (discountType === 'percentage') discountAmount = (subtotal * discount) / 100;
  const taxTotal = processedItems.reduce((sum, item) => sum + item.taxAmount, 0);
  const total = subtotal - discountAmount + taxTotal + shippingCost;

  let fsoId = fieldSalesOfficer || customerDoc.fieldSalesOfficer_id || null;
  let clientId = customerDoc.client_id || null;
  let commissionRate = 0;
  if (fsoId) { const fso = await User.findById(fsoId); if (fso) commissionRate = fso.commissionRate || 0; }

  const orderData = {
    client_id: clientId, customer_id: customer_id, fieldSalesOfficer_id: fsoId,
    subtotal, discount: discountAmount, discountType, taxAmount: taxTotal,
    shippingCost, total, commission_rate: commissionRate,
    commission_amount: commissionRate > 0 ? (total * commissionRate) / 100 : 0,
    shippingAddress: shippingAddress ? JSON.stringify(shippingAddress) : null,
    billingAddress: billingAddress ? JSON.stringify(billingAddress) : (shippingAddress ? JSON.stringify(shippingAddress) : null),
    notes, internalNotes, paymentMethod, source: 'admin',
    expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : null,
    status: 'pending', paymentStatus: 'pending',
  };

  const order = await Order.createWithItems(orderData, processedItems);

  // Decrement stock
  for (const item of processedItems) {
    const product = await Product.findById(item.product_id);
    if (product && product.trackInventory) {
      await Product.updateStock(product.id, -item.quantity);
    }
    await Product.incrementSales(item.product_id, item.price * item.quantity);
  }

  // Update customer stats
  await Customer.updateStats(customer_id);

  // Create commission if FSO assigned
  if (fsoId && commissionRate > 0) {
    const commissionData = {
      fieldSalesOfficer_id: fsoId, client_id: clientId, order_id: order.id,
      customer_id, orderAmount: total, commissionRate,
      commissionAmount: (total * commissionRate) / 100, status: 'pending',
    };
    const periodData = await Commission.setPeriod(commissionData);
    await Commission.create(periodData);
  }

  // Create payment record
  const paymentStatus = paymentMethod === 'card' ? 'completed' : 'pending';
  await pool.query(
    `INSERT INTO payments (order_id, user_id, client_id, amount, method, status, gateway, metadata, paidAt)
     VALUES (?, ?, ?, ?, ?, ?, 'admin', ?, ${paymentStatus === 'completed' ? 'NOW()' : 'NULL'})`,
    [order.id, req.user.id, clientId || 0, total, paymentMethod || 'other', paymentStatus, JSON.stringify({ createdBy: 'super_admin' })]
  );

  res.status(201).json({ success: true, data: order });
});
