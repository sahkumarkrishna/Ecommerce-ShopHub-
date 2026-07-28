const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const ReturnPolicy = require('../../../models/ReturnPolicy');

exports.getReturnPolicyStats = asyncHandler(async (req, res, next) => {
  const [rows] = await ReturnPolicy.pool.query(
    'SELECT COUNT(*) as total, SUM(CASE WHEN is_return_available = 1 THEN 1 ELSE 0 END) as returnable, SUM(CASE WHEN refundable = 1 THEN 1 ELSE 0 END) as refundable FROM return_policies'
  );
  res.status(200).json({ success: true, data: rows[0] || { total: 0, returnable: 0, refundable: 0 } });
});

exports.getReturnPolicies = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, sort = '-created_at' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [policies, total] = await Promise.all([
    ReturnPolicy.find('1=1', [], { limit: limitNum, offset, orderBy }),
    ReturnPolicy.count('1=1', []),
  ]);

  res.status(200).json({ success: true, count: policies.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: policies });
});

exports.getReturnPolicy = asyncHandler(async (req, res, next) => {
  const policy = await ReturnPolicy.findOne('id = ?', [req.params.id]);
  if (!policy) return next(new ErrorResponse('Return policy not found', 404));
  res.status(200).json({ success: true, data: policy });
});

exports.getPolicyByProduct = asyncHandler(async (req, res, next) => {
  const policy = await ReturnPolicy.findOne('product_id = ?', [req.params.productId]);
  if (!policy) {
    return next(new ErrorResponse('No return policy found for this product', 404));
  }
  res.status(200).json({ success: true, data: policy });
});

exports.createReturnPolicy = asyncHandler(async (req, res, next) => {
  const productId = parseInt(req.body.productId ?? req.body.product_id, 10);
  if (!productId || isNaN(productId) || productId > 2147483647) return next(new ErrorResponse('Valid Product ID is required', 400));
  const policy = await ReturnPolicy.create({
    product_id: productId,
    is_return_available: req.body.isReturnAvailable !== undefined ? req.body.isReturnAvailable : (req.body.is_return_available !== undefined ? req.body.is_return_available : true),
    return_window_days: parseInt(req.body.returnWindowDays ?? req.body.return_window_days ?? 7, 10) || 7,
    replacement_available: req.body.replacementAvailable !== undefined ? req.body.replacementAvailable : (req.body.replacement_available !== undefined ? req.body.replacement_available : true),
    exchange_available: req.body.exchangeAvailable !== undefined ? req.body.exchangeAvailable : (req.body.exchange_available !== undefined ? req.body.exchange_available : true),
    pickup_available: req.body.pickupAvailable !== undefined ? req.body.pickupAvailable : (req.body.pickup_available !== undefined ? req.body.pickup_available : true),
    refundable: req.body.refundable !== undefined ? req.body.refundable : true,
    return_conditions: req.body.returnConditions || req.body.return_conditions || [],
  });
  res.status(201).json({ success: true, data: policy });
});

exports.updateReturnPolicy = asyncHandler(async (req, res, next) => {
  const policy = await ReturnPolicy.findOne('id = ?', [req.params.id]);
  if (!policy) return next(new ErrorResponse('Return policy not found', 404));
  const updated = await ReturnPolicy.update(req.params.id, req.body);
  res.status(200).json({ success: true, data: updated });
});

exports.deleteReturnPolicy = asyncHandler(async (req, res, next) => {
  const policy = await ReturnPolicy.findOne('id = ?', [req.params.id]);
  if (!policy) return next(new ErrorResponse('Return policy not found', 404));
  await ReturnPolicy.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Return policy deleted' });
});
