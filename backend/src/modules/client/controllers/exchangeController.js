const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Exchange = require('../../../models/Exchange');
const { getPool } = require('../../../config/db');

exports.getExchanges = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, sort = '-created_at' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const conditions = ['1=1'];
  const params = [];
  if (status) { conditions.push('exchange_status = ?'); params.push(status); }
  if (search) {
    conditions.push('(exchange_reason LIKE ? OR return_request_id LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.join(' AND ');
  const [exchanges, total] = await Promise.all([
    Exchange.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Exchange.count(whereClause, params),
  ]);

  res.status(200).json({ success: true, count: exchanges.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: exchanges });
});

exports.getExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.findOne('id = ?', [req.params.id]);
  if (!exchange) return next(new ErrorResponse('Exchange not found', 404));
  res.status(200).json({ success: true, data: exchange });
});

exports.createExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.create({
    return_request_id: req.body.returnRequestId || req.body.return_request_id,
    old_product_id: req.body.oldProductId || req.body.old_product_id,
    new_product_id: req.body.newProductId || req.body.new_product_id,
    exchange_reason: req.body.exchangeReason || req.body.exchange_reason,
    additional_amount: req.body.additionalAmount || req.body.additional_amount || 0,
    exchange_status: req.body.status || 'pending',
  });
  res.status(201).json({ success: true, data: exchange });
});

exports.updateExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.findOne('id = ?', [req.params.id]);
  if (!exchange) return next(new ErrorResponse('Exchange not found', 404));
  if (['delivered', 'cancelled'].includes(exchange.exchange_status)) return next(new ErrorResponse('Cannot update exchange in current status', 400));

  const updates = {};
  if (req.body.exchangeReason || req.body.exchange_reason) updates.exchange_reason = req.body.exchangeReason || req.body.exchange_reason;
  if (req.body.additionalAmount || req.body.additional_amount !== undefined) updates.additional_amount = req.body.additionalAmount || req.body.additional_amount;
  if (req.body.newProductId || req.body.new_product_id) updates.new_product_id = req.body.newProductId || req.body.new_product_id;
  if (req.body.status) updates.exchange_status = req.body.status;

  const updated = await Exchange.update(req.params.id, updates);
  res.status(200).json({ success: true, data: updated });
});

exports.deleteExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.findOne('id = ?', [req.params.id]);
  if (!exchange) return next(new ErrorResponse('Exchange not found', 404));
  if (['shipped', 'delivered'].includes(exchange.exchange_status)) return next(new ErrorResponse('Cannot delete exchange in current status', 400));
  await Exchange.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Exchange deleted' });
});

exports.approveExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.findOne('id = ?', [req.params.id]);
  if (!exchange) return next(new ErrorResponse('Exchange not found', 404));
  if (exchange.exchange_status !== 'pending') return next(new ErrorResponse('Only pending exchanges can be approved', 400));

  const updated = await Exchange.update(req.params.id, { exchange_status: 'approved' });
  res.status(200).json({ success: true, data: updated });
});

exports.shipExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.findOne('id = ?', [req.params.id]);
  if (!exchange) return next(new ErrorResponse('Exchange not found', 404));
  if (exchange.exchange_status !== 'approved') return next(new ErrorResponse('Only approved exchanges can be shipped', 400));

  const updated = await Exchange.update(req.params.id, { exchange_status: 'shipped' });
  res.status(200).json({ success: true, data: updated });
});

exports.deliverExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.findOne('id = ?', [req.params.id]);
  if (!exchange) return next(new ErrorResponse('Exchange not found', 404));
  if (exchange.exchange_status !== 'shipped') return next(new ErrorResponse('Only shipped exchanges can be marked as delivered', 400));

  const updated = await Exchange.update(req.params.id, { exchange_status: 'delivered' });
  res.status(200).json({ success: true, data: updated });
});

exports.cancelExchange = asyncHandler(async (req, res, next) => {
  const exchange = await Exchange.findOne('id = ?', [req.params.id]);
  if (!exchange) return next(new ErrorResponse('Exchange not found', 404));
  if (exchange.exchange_status === 'delivered') return next(new ErrorResponse('Cannot cancel a delivered exchange', 400));

  const updated = await Exchange.update(req.params.id, { exchange_status: 'cancelled' });
  res.status(200).json({ success: true, data: updated });
});

exports.getExchangeStats = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const pool = getPool();
  const conditions = ['1=1'];
  const params = [];
  if (startDate) { conditions.push('created_at >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(endDate); }
  const whereClause = conditions.join(' AND ');

  const [stats] = await pool.query(`
    SELECT
      COUNT(*) as totalExchanges,
      SUM(CASE WHEN exchange_status = 'pending' THEN 1 ELSE 0 END) as pendingCount,
      SUM(CASE WHEN exchange_status = 'approved' THEN 1 ELSE 0 END) as approvedCount,
      SUM(CASE WHEN exchange_status = 'shipped' THEN 1 ELSE 0 END) as shippedCount,
      SUM(CASE WHEN exchange_status = 'delivered' THEN 1 ELSE 0 END) as deliveredCount,
      SUM(CASE WHEN exchange_status = 'cancelled' THEN 1 ELSE 0 END) as cancelledCount,
      COALESCE(SUM(additional_amount), 0) as totalAdditionalAmount
    FROM exchanges WHERE ${whereClause}
  `, params);

  const [monthlyTrend] = await pool.query(`
    SELECT YEAR(created_at) as year, MONTH(created_at) as month, COUNT(*) as count,
      COALESCE(SUM(additional_amount), 0) as totalAmount
    FROM exchanges WHERE ${whereClause}
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY year ASC, month ASC LIMIT 12
  `, params);

  const [statusBreakdown] = await pool.query(`
    SELECT exchange_status as status, COUNT(*) as count
    FROM exchanges WHERE ${whereClause}
    GROUP BY exchange_status ORDER BY count DESC
  `, params);

  res.status(200).json({ success: true, data: { overview: stats[0] || { totalExchanges: 0, pendingCount: 0, approvedCount: 0, shippedCount: 0, deliveredCount: 0, cancelledCount: 0, totalAdditionalAmount: 0 }, monthlyTrend, statusBreakdown } });
});
