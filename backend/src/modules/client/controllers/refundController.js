const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Refund = require('../../../models/Refund');
const { getPool } = require('../../../config/db');

exports.getRefunds = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, sort = '-created_at' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const pool = getPool();
  const conditions = ['1=1'];
  const params = [];
  if (status) { conditions.push('r.refund_status = ?'); params.push(status); }
  if (search) {
    conditions.push('(r.refund_reason LIKE ? OR r.transaction_id LIKE ? OR cu.name LIKE ? OR o.orderNumber LIKE ? OR rr.returnNumber LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.join(' AND ');

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM refunds r LEFT JOIN customers cu ON r.customer_id = cu.id LEFT JOIN orders o ON r.order_id = o.id LEFT JOIN return_requests rr ON r.return_request_id = rr.id WHERE ${whereClause}`, [...params]);

  params.push(limitNum, offset);
  const [rows] = await pool.query(`
    SELECT r.*,
      cu.name AS customer_name, cu.email AS customer_email,
      o.orderNumber AS order_orderNumber,
      rr.returnNumber AS return_returnNumber
    FROM refunds r
    LEFT JOIN customers cu ON r.customer_id = cu.id
    LEFT JOIN orders o ON r.order_id = o.id
    LEFT JOIN return_requests rr ON r.return_request_id = rr.id
    WHERE ${whereClause}
    ORDER BY r.created_at DESC
    LIMIT ? OFFSET ?
  `, params);

  const data = rows.map(r => ({
    id: r.id,
    refundNumber: r.refund_number || `REF-${String(r.id).padStart(3, '0')}`,
    return_id: r.return_request_id,
    order_id: r.order_id,
    customer_id: r.customer_id,
    amount: r.refund_amount,
    method: r.refund_method,
    status: r.refund_status,
    reason: r.refund_reason,
    bankName: r.bank_name,
    bankAccount: r.bank_account_number,
    bankHolder: r.bank_holder_name,
    transactionId: r.transaction_id,
    processed_by: r.processed_by,
    processed_at: r.processed_at,
    expected_refund_date: r.expected_refund_date,
    created_at: r.created_at,
    updated_at: r.updated_at,
    customer: r.customer_name ? { name: r.customer_name, email: r.customer_email } : null,
    order: r.order_orderNumber ? { orderNumber: r.order_orderNumber } : null,
    return: r.return_returnNumber ? { returnNumber: r.return_returnNumber } : null,
  }));

  res.status(200).json({ success: true, count: data.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data });
});

exports.getRefund = asyncHandler(async (req, res, next) => {
  const refund = await Refund.findOne('id = ?', [req.params.id]);
  if (!refund) return next(new ErrorResponse('Refund not found', 404));
  res.status(200).json({ success: true, data: refund });
});

exports.createRefund = asyncHandler(async (req, res, next) => {
  const refund = await Refund.create({
    return_request_id: req.body.returnRequestId || req.body.return_request_id,
    order_id: req.body.orderId || req.body.order_id,
    customer_id: req.body.customerId || req.body.customer_id,
    refund_amount: req.body.refundAmount || req.body.refund_amount,
    refund_method: req.body.refundMethod || req.body.refund_method || 'original_payment_method',
    refund_reason: req.body.refundReason || req.body.refund_reason,
    bank_holder_name: req.body.bankHolderName || req.body.bank_holder_name,
    bank_account_number: req.body.bankAccountNumber || req.body.bank_account_number,
    bank_ifsc: req.body.bankIfsc || req.body.bank_ifsc,
    bank_name: req.body.bankName || req.body.bank_name,
    transaction_id: req.body.transactionId || req.body.transaction_id,
    refund_status: req.body.status || 'pending',
    expected_refund_date: req.body.expectedRefundDate || req.body.expected_refund_date,
  });
  res.status(201).json({ success: true, data: refund });
});

exports.updateRefund = asyncHandler(async (req, res, next) => {
  const refund = await Refund.findOne('id = ?', [req.params.id]);
  if (!refund) return next(new ErrorResponse('Refund not found', 404));
  if (['completed', 'cancelled'].includes(refund.refund_status)) return next(new ErrorResponse('Cannot update refund in current status', 400));

  const updates = {};
  if (req.body.refundAmount || req.body.refund_amount) updates.refund_amount = req.body.refundAmount || req.body.refund_amount;
  if (req.body.refundMethod || req.body.refund_method) updates.refund_method = req.body.refundMethod || req.body.refund_method;
  if (req.body.refundReason || req.body.refund_reason) updates.refund_reason = req.body.refundReason || req.body.refund_reason;
  if (req.body.bankHolderName || req.body.bank_holder_name) updates.bank_holder_name = req.body.bankHolderName || req.body.bank_holder_name;
  if (req.body.bankAccountNumber || req.body.bank_account_number) updates.bank_account_number = req.body.bankAccountNumber || req.body.bank_account_number;
  if (req.body.bankIfsc || req.body.bank_ifsc) updates.bank_ifsc = req.body.bankIfsc || req.body.bank_ifsc;
  if (req.body.bankName || req.body.bank_name) updates.bank_name = req.body.bankName || req.body.bank_name;
  if (req.body.transactionId || req.body.transaction_id) updates.transaction_id = req.body.transactionId || req.body.transaction_id;
  if (req.body.status) updates.refund_status = req.body.status;
  if (req.body.expectedRefundDate || req.body.expected_refund_date) updates.expected_refund_date = req.body.expectedRefundDate || req.body.expected_refund_date;

  const updated = await Refund.update(req.params.id, updates);
  res.status(200).json({ success: true, data: updated });
});

exports.deleteRefund = asyncHandler(async (req, res, next) => {
  const refund = await Refund.findOne('id = ?', [req.params.id]);
  if (!refund) return next(new ErrorResponse('Refund not found', 404));
  if (refund.refund_status === 'completed') return next(new ErrorResponse('Cannot delete a completed refund', 400));
  await Refund.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Refund deleted' });
});

exports.processRefund = asyncHandler(async (req, res, next) => {
  const { refundMethod, transactionId, notes } = req.body;
  const refund = await Refund.findOne('id = ?', [req.params.id]);
  if (!refund) return next(new ErrorResponse('Refund not found', 404));
  if (refund.refund_status !== 'pending') return next(new ErrorResponse('Only pending refunds can be processed', 400));

  const updates = { refund_status: 'processing', processed_at: new Date(), processed_by: req.user.id };
  if (refundMethod) updates.refund_method = refundMethod;
  if (transactionId) updates.transaction_id = transactionId;
  const updated = await Refund.update(req.params.id, updates);
  res.status(200).json({ success: true, data: updated });
});

exports.cancelRefund = asyncHandler(async (req, res, next) => {
  const refund = await Refund.findOne('id = ?', [req.params.id]);
  if (!refund) return next(new ErrorResponse('Refund not found', 404));
  if (refund.refund_status === 'completed') return next(new ErrorResponse('Cannot cancel a completed refund', 400));

  const updates = { refund_status: 'cancelled' };
  const updated = await Refund.update(req.params.id, updates);
  res.status(200).json({ success: true, data: updated });
});

exports.getRefundStats = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const pool = getPool();
  const conditions = ['1=1'];
  const params = [];
  if (startDate) { conditions.push('created_at >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(endDate); }
  const whereClause = conditions.join(' AND ');

  const [stats] = await pool.query(`
    SELECT
      COUNT(*) as totalRefunds,
      COALESCE(SUM(refund_amount), 0) as totalRefundAmount,
      COALESCE(AVG(refund_amount), 0) as avgRefundAmount,
      SUM(CASE WHEN refund_status = 'pending' THEN 1 ELSE 0 END) as pendingCount,
      COALESCE(SUM(CASE WHEN refund_status = 'pending' THEN refund_amount ELSE 0 END), 0) as pendingAmount,
      SUM(CASE WHEN refund_status = 'completed' THEN 1 ELSE 0 END) as processedCount,
      COALESCE(SUM(CASE WHEN refund_status = 'completed' THEN refund_amount ELSE 0 END), 0) as processedAmount,
      SUM(CASE WHEN refund_status = 'cancelled' THEN 1 ELSE 0 END) as cancelledCount,
      COALESCE(SUM(CASE WHEN refund_status = 'cancelled' THEN refund_amount ELSE 0 END), 0) as cancelledAmount
    FROM refunds WHERE ${whereClause}
  `, params);

  const [monthlyTrend] = await pool.query(`
    SELECT YEAR(created_at) as year, MONTH(created_at) as month, COUNT(*) as count,
      COALESCE(SUM(refund_amount), 0) as totalAmount
    FROM refunds WHERE ${whereClause}
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY year ASC, month ASC LIMIT 12
  `, params);

  res.status(200).json({ success: true, data: { overview: stats[0] || { totalRefunds: 0, totalRefundAmount: 0, avgRefundAmount: 0, pendingCount: 0, pendingAmount: 0, processedCount: 0, processedAmount: 0, cancelledCount: 0, cancelledAmount: 0 }, monthlyTrend } });
});
