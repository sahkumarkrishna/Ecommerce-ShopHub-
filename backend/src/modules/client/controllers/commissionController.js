const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Commission = require('../../../models/Commission');
const Order = require('../../../models/Order');
const User = require('../../../models/User');
const Customer = require('../../../models/Customer');
const { getPool } = require('../../../config/db');
const { createNotification } = require('../../shared/controllers/notificationController');

async function populateCommission(commission) {
  if (!commission) return null;
  const [fso, customer, order, client, approvedBy, paidBy] = await Promise.all([
    commission.fieldSalesOfficer_id ? User.findById(commission.fieldSalesOfficer_id) : null,
    commission.customer_id ? Customer.findById(commission.customer_id) : null,
    commission.order_id ? Order.findById(commission.order_id) : null,
    commission.client_id ? User.findById(commission.client_id) : null,
    commission.approvedBy_id ? User.findById(commission.approvedBy_id) : null,
    commission.paidBy_id ? User.findById(commission.paidBy_id) : null,
  ]);
  return {
    ...commission,
    fieldSalesOfficer: fso ? { id: fso.id, name: fso.name, email: fso.email, employeeId: fso.employeeId } : null,
    customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone, companyName: customer.companyName } : null,
    order: order ? { id: order.id, orderNumber: order.orderNumber, total: order.total, status: order.status } : null,
    client: client ? { id: client.id, name: client.name, company_name: client.company_name, company_phone: client.company_phone, company_email: client.company_email } : null,
    approvedBy: approvedBy ? { id: approvedBy.id, name: approvedBy.name } : null,
    paidBy: paidBy ? { id: paidBy.id, name: paidBy.name } : null,
  };
}

exports.getCommissions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, fieldSalesOfficer, startDate, endDate, sort = '-created_at' } = req.query;
  const conditions = ['client_id = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (fieldSalesOfficer) { conditions.push('fieldSalesOfficer_id = ?'); params.push(fieldSalesOfficer); }
  if (startDate) { conditions.push('created_at >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(endDate); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [commissions, total] = await Promise.all([
    Commission.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Commission.count(whereClause, params),
  ]);

  const populated = await Promise.all(commissions.map(c => populateCommission(c)));
  res.status(200).json({ success: true, count: populated.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: populated });
});

exports.getCommission = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const commission = await Commission.findOne(conditions.join(' AND '), params);
  if (!commission) return next(new ErrorResponse('Commission not found', 404));

  const enriched = await populateCommission(commission);
  if (enriched.order && enriched.customer) {
    const [orderItems, customerAddresses] = await Promise.all([
      Order.getItems(commission.order_id),
      Customer.getAddresses(commission.customer_id),
    ]);
    enriched.order.items = orderItems;
    enriched.customer.addresses = customerAddresses;
  }
  res.status(200).json({ success: true, data: enriched });
});

exports.approveCommission = asyncHandler(async (req, res, next) => {
  const { notes } = req.body;
  const commission = await Commission.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!commission) return next(new ErrorResponse('Commission not found', 404));
  if (commission.status !== 'pending') return next(new ErrorResponse('Only pending commissions can be approved', 400));

  const updates = { status: 'approved', approvedBy_id: req.user.id, approvedAt: new Date() };
  if (notes) updates.internalNotes = notes;
  await Commission.update(commission.id, updates);

  const updated = await Commission.findById(commission.id);
  const populated = await populateCommission(updated);

  createNotification({ recipient: commission.fieldSalesOfficer_id, sender: req.user.id, type: 'commission_approved', title: 'Commission Approved', message: `Your commission of ₹${commission.commissionAmount} has been approved`, data: { commissionId: commission.id, amount: commission.commissionAmount } }).catch(() => {});
  res.status(200).json({ success: true, data: populated });
});

exports.rejectCommission = asyncHandler(async (req, res, next) => {
  const { reason } = req.body;
  if (!reason) return next(new ErrorResponse('Rejection reason is required', 400));
  const commission = await Commission.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!commission) return next(new ErrorResponse('Commission not found', 404));
  if (commission.status !== 'pending') return next(new ErrorResponse('Only pending commissions can be rejected', 400));

  await Commission.update(commission.id, { status: 'rejected', rejectionReason: reason, approvedBy_id: req.user.id, approvedAt: new Date() });
  createNotification({ recipient: commission.fieldSalesOfficer_id, sender: req.user.id, type: 'commission_rejected', title: 'Commission Rejected', message: `Your commission has been rejected: ${reason}`, data: { commissionId: commission.id, reason } }).catch(() => {});

  const updated = await Commission.findById(commission.id);
  const populated = await populateCommission(updated);
  res.status(200).json({ success: true, data: populated });
});

exports.payCommission = asyncHandler(async (req, res, next) => {
  const { paymentReference, paymentMethod, notes } = req.body;
  const commission = await Commission.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!commission) return next(new ErrorResponse('Commission not found', 404));
  if (commission.status !== 'approved') return next(new ErrorResponse('Only approved commissions can be paid', 400));

  const updates = { status: 'paid', paidBy_id: req.user.id, paidAt: new Date(), paymentReference, paymentMethod };
  if (notes) updates.internalNotes = notes;
  await Commission.update(commission.id, updates);

  const updated = await Commission.findById(commission.id);
  const populated = await populateCommission(updated);

  createNotification({ recipient: commission.fieldSalesOfficer_id, sender: req.user.id, type: 'commission_paid', title: 'Commission Paid', message: `Your commission of ₹${commission.commissionAmount} has been paid`, data: { commissionId: commission.id, amount: commission.commissionAmount } }).catch(() => {});
  res.status(200).json({ success: true, data: populated });
});

exports.bulkApproveCommissions = asyncHandler(async (req, res, next) => {
  const { ids, notes } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) return next(new ErrorResponse('Please provide commission IDs', 400));

  const placeholders = ids.map(() => '?').join(',');
  const pool = getPool();
  const [commissions] = await pool.query(
    `SELECT id FROM commissions WHERE id IN (${placeholders}) AND client_id = ? AND status = 'pending'`,
    [...ids, req.user.id]
  );
  if (commissions.length === 0) return next(new ErrorResponse('No pending commissions found', 404));

  const idsToUpdate = commissions.map(c => c.id);
  const updatePlaceholders = idsToUpdate.map(() => '?').join(',');
  await pool.query(
    `UPDATE commissions SET status = 'approved', approvedBy_id = ?, approvedAt = NOW(), internalNotes = ? WHERE id IN (${updatePlaceholders})`,
    [req.user.id, notes || null, ...idsToUpdate]
  );

  res.status(200).json({ success: true, message: `${commissions.length} commissions approved`, approvedCount: commissions.length });
});

exports.bulkPayCommissions = asyncHandler(async (req, res, next) => {
  const { ids, paymentReference, paymentMethod, notes } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) return next(new ErrorResponse('Please provide commission IDs', 400));

  const placeholders = ids.map(() => '?').join(',');
  const pool = getPool();
  const [commissions] = await pool.query(
    `SELECT id FROM commissions WHERE id IN (${placeholders}) AND client_id = ? AND status = 'approved'`,
    [...ids, req.user.id]
  );
  if (commissions.length === 0) return next(new ErrorResponse('No approved commissions found', 404));

  const idsToUpdate = commissions.map(c => c.id);
  const updatePlaceholders = idsToUpdate.map(() => '?').join(',');
  await pool.query(
    `UPDATE commissions SET status = 'paid', paidBy_id = ?, paidAt = NOW(), paymentReference = ?, paymentMethod = ?, internalNotes = ? WHERE id IN (${updatePlaceholders})`,
    [req.user.id, paymentReference || null, paymentMethod || null, notes || null, ...idsToUpdate]
  );

  res.status(200).json({ success: true, message: `${commissions.length} commissions marked as paid`, paidCount: commissions.length });
});

exports.getCommissionStats = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const pool = getPool();
  const conditions = ['client_id = ?'];
  const params = [req.user.id];
  if (startDate) { conditions.push('created_at >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(endDate); }
  const whereClause = conditions.join(' AND ');

  const [stats] = await pool.query(`
    SELECT
      COUNT(*) as totalCommissions,
      COALESCE(SUM(commissionAmount), 0) as totalAmount,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) as pendingCount,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN commissionAmount ELSE 0 END), 0) as pendingAmount,
      COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) as approvedCount,
      COALESCE(SUM(CASE WHEN status = 'approved' THEN commissionAmount ELSE 0 END), 0) as approvedAmount,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END), 0) as paidCount,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN commissionAmount ELSE 0 END), 0) as paidAmount,
      COALESCE(SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END), 0) as rejectedCount,
      COALESCE(SUM(CASE WHEN status = 'rejected' THEN commissionAmount ELSE 0 END), 0) as rejectedAmount
    FROM commissions WHERE ${whereClause}
  `, params);

  const [byFSO] = await pool.query(`
    SELECT c.fieldSalesOfficer_id as _id, COUNT(*) as count, COALESCE(SUM(c.commissionAmount), 0) as totalAmount,
      COALESCE(SUM(CASE WHEN c.status = 'pending' THEN c.commissionAmount ELSE 0 END), 0) as pendingAmount,
      COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.commissionAmount ELSE 0 END), 0) as paidAmount,
      u.name, u.employeeId, u.email
    FROM commissions c LEFT JOIN users u ON c.fieldSalesOfficer_id = u.id
    WHERE ${whereClause}
    GROUP BY c.fieldSalesOfficer_id, u.name, u.employeeId, u.email
    ORDER BY totalAmount DESC
  `, params);

  const [monthlyTrend] = await pool.query(`
    SELECT YEAR(created_at) as year, MONTH(created_at) as month, COUNT(*) as count,
      COALESCE(SUM(commissionAmount), 0) as totalAmount,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN commissionAmount ELSE 0 END), 0) as paidAmount
    FROM commissions WHERE ${whereClause}
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY year ASC, month ASC LIMIT 12
  `, params);

  res.status(200).json({ success: true, data: { overview: stats[0] || { totalCommissions: 0, totalAmount: 0, pendingCount: 0, pendingAmount: 0, approvedCount: 0, approvedAmount: 0, paidCount: 0, paidAmount: 0, rejectedCount: 0, rejectedAmount: 0 }, byFSO, monthlyTrend } });
});

exports.getFsoDashboard = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const summary = await Commission.getSummaryForFSO(req.user.id, startDate, endDate);
  const currentYear = new Date().getFullYear();
  const monthlyReport = await Commission.getMonthlyReport(req.user.id, currentYear, new Date().getMonth() + 1);

  const recentCommissions = await Commission.findByFSO(req.user.id, { limit: 10, startDate, endDate });
  const pendingCommissions = await Commission.findByFSO(req.user.id, { limit: 5, status: 'pending' });

  const enrichedRecent = await Promise.all(recentCommissions.map(async (c) => {
    const [customer, order, client] = await Promise.all([
      c.customer_id ? Customer.findById(c.customer_id) : null,
      c.order_id ? Order.findById(c.order_id) : null,
      c.client_id ? User.findById(c.client_id) : null,
    ]);
    return {
      ...c,
      customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone, companyName: customer.companyName } : null,
      order: order ? { id: order.id, orderNumber: order.orderNumber, total: order.total, status: order.status } : null,
      client: client ? { id: client.id, name: client.name, company_name: client.company_name } : null,
    };
  }));

  const enrichedPending = await Promise.all(pendingCommissions.map(async (c) => {
    const [customer, order] = await Promise.all([
      c.customer_id ? Customer.findById(c.customer_id) : null,
      c.order_id ? Order.findById(c.order_id) : null,
    ]);
    return {
      ...c,
      customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone, companyName: customer.companyName } : null,
      order: order ? { id: order.id, orderNumber: order.orderNumber, total: order.total } : null,
    };
  }));

  res.status(200).json({ success: true, data: { summary, monthlyReport, recentCommissions: enrichedRecent, pendingCommissions: enrichedPending } });
});

exports.getFsoHistory = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, startDate, endDate, sort = '-created_at' } = req.query;
  const conditions = ['fieldSalesOfficer_id = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (startDate) { conditions.push('created_at >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(endDate); }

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
      customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone, companyName: customer.companyName } : null,
      order: order ? { id: order.id, orderNumber: order.orderNumber, total: order.total, status: order.status } : null,
      client: client ? { id: client.id, name: client.name, company_name: client.company_name } : null,
    };
  }));

  res.status(200).json({ success: true, count: enriched.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: enriched });
});

exports.getFsoPerformance = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const pool = getPool();

  const commissionConditions = ['fieldSalesOfficer_id = ?'];
  const commissionParams = [req.user.id];
  if (startDate) { commissionConditions.push('created_at >= ?'); commissionParams.push(startDate); }
  if (endDate) { commissionConditions.push('created_at <= ?'); commissionParams.push(endDate); }
  const commissionWhere = commissionConditions.join(' AND ');

  const [commissionMetrics] = await pool.query(`
    SELECT
      COUNT(*) as totalCommissions,
      COALESCE(SUM(commissionAmount), 0) as totalEarned,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN commissionAmount ELSE 0 END), 0) as pendingEarnings,
      COALESCE(SUM(CASE WHEN status = 'approved' THEN commissionAmount ELSE 0 END), 0) as approvedEarnings,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN commissionAmount ELSE 0 END), 0) as paidEarnings,
      COALESCE(AVG(commissionAmount), 0) as avgCommission,
      COALESCE(AVG(commissionRate), 0) as avgRate
    FROM commissions WHERE ${commissionWhere}
  `, commissionParams);

  const orderConditions = ['fieldSalesOfficer_id = ?'];
  const orderParams = [req.user.id];
  if (startDate) { orderConditions.push('created_at >= ?'); orderParams.push(startDate); }
  if (endDate) { orderConditions.push('created_at <= ?'); orderParams.push(endDate); }
  const orderWhere = orderConditions.join(' AND ');

  const [orderMetrics] = await pool.query(`
    SELECT
      COUNT(*) as totalOrders,
      COALESCE(SUM(total), 0) as totalRevenue,
      COALESCE(AVG(total), 0) as avgOrderValue,
      SUM(CASE WHEN status IN ('delivered', 'completed') THEN 1 ELSE 0 END) as deliveredOrders,
      SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelledOrders
    FROM orders WHERE ${orderWhere}
  `, orderParams);

  const [monthlyPerformance] = await pool.query(`
    SELECT YEAR(created_at) as year, MONTH(created_at) as month,
      COUNT(*) as commissions,
      COALESCE(SUM(commissionAmount), 0) as earned,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN commissionAmount ELSE 0 END), 0) as paid
    FROM commissions WHERE ${commissionWhere}
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY year ASC, month ASC LIMIT 12
  `, commissionParams);

  const topCustomerParams = [req.user.id];
  if (startDate) topCustomerParams.push(startDate);
  if (endDate) topCustomerParams.push(endDate);

  const [topCustomers] = await pool.query(`
    SELECT c.customer_id as _id, COUNT(*) as commissionCount,
      COALESCE(SUM(c.commissionAmount), 0) as totalCommission,
      COALESCE(SUM(c.orderAmount), 0) as totalOrderValue,
      cust.name, cust.phone, cust.companyName
    FROM commissions c LEFT JOIN customers cust ON c.customer_id = cust.id
    WHERE c.fieldSalesOfficer_id = ?
    ${startDate ? 'AND c.created_at >= ?' : ''}
    ${endDate ? 'AND c.created_at <= ?' : ''}
    GROUP BY c.customer_id, cust.name, cust.phone, cust.companyName
    ORDER BY totalCommission DESC LIMIT 10
  `, topCustomerParams);

  res.status(200).json({ success: true, data: { commissionMetrics: commissionMetrics[0] || { totalCommissions: 0, totalEarned: 0, pendingEarnings: 0, approvedEarnings: 0, paidEarnings: 0, avgCommission: 0, avgRate: 0 }, orderMetrics: orderMetrics[0] || { totalOrders: 0, totalRevenue: 0, avgOrderValue: 0, deliveredOrders: 0, cancelledOrders: 0 }, monthlyPerformance, topCustomers } });
});
