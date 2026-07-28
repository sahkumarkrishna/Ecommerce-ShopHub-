const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const PaymentData = require('../../../models/PaymentData');

exports.getPaymentData = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, sort = '-created_at' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  let data, total;
  if (search) {
    data = await PaymentData.search(req.user.id, search, { limit: limitNum, offset });
    total = data.length;
  } else {
    const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;
    [data, total] = await Promise.all([
      PaymentData.findByOwner(req.user.id, { limit: limitNum, offset, orderBy, status }),
      PaymentData.countByOwner(req.user.id, status),
    ]);
  }

  res.status(200).json({ success: true, count: data.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data });
});

exports.getPaymentDataById = asyncHandler(async (req, res, next) => {
  const item = await PaymentData.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!item) return next(new ErrorResponse('Payment data not found', 404));
  res.status(200).json({ success: true, data: item });
});

exports.createPaymentData = asyncHandler(async (req, res, next) => {
  req.body.owner_id = req.user.id;
  const item = await PaymentData.create(req.body);
  res.status(201).json({ success: true, data: item });
});

exports.updatePaymentData = asyncHandler(async (req, res, next) => {
  const item = await PaymentData.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!item) return next(new ErrorResponse('Payment data not found', 404));
  const updated = await PaymentData.update(req.params.id, req.body);
  res.status(200).json({ success: true, data: updated });
});

exports.deletePaymentData = asyncHandler(async (req, res, next) => {
  const item = await PaymentData.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!item) return next(new ErrorResponse('Payment data not found', 404));
  await PaymentData.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Deleted' });
});

exports.getPaymentDataStats = asyncHandler(async (req, res, next) => {
  const [total, completed, pending, failed] = await Promise.all([
    PaymentData.countByOwner(req.user.id),
    PaymentData.countByOwner(req.user.id, 'completed'),
    PaymentData.countByOwner(req.user.id, 'pending'),
    PaymentData.countByOwner(req.user.id, 'failed'),
  ]);
  res.status(200).json({ success: true, data: { total, completed, pending, failed } });
});
