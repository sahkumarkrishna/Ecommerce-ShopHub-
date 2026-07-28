const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const OrdersData = require('../../../models/OrdersData');

exports.getOrdersData = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, orderStatus, search, sort = '-created_at' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  let data, total;
  if (search) {
    data = await OrdersData.search(req.user.id, search, { limit: limitNum, offset });
    total = data.length;
  } else {
    const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;
    [data, total] = await Promise.all([
      OrdersData.findByOwner(req.user.id, { limit: limitNum, offset, orderBy, orderStatus }),
      OrdersData.countByOwner(req.user.id, orderStatus),
    ]);
  }

  res.status(200).json({ success: true, count: data.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data });
});

exports.getOrdersDataById = asyncHandler(async (req, res, next) => {
  const item = await OrdersData.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!item) return next(new ErrorResponse('Order data not found', 404));
  res.status(200).json({ success: true, data: item });
});

exports.createOrdersData = asyncHandler(async (req, res, next) => {
  req.body.owner_id = req.user.id;
  const item = await OrdersData.create(req.body);
  res.status(201).json({ success: true, data: item });
});

exports.updateOrdersData = asyncHandler(async (req, res, next) => {
  const item = await OrdersData.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!item) return next(new ErrorResponse('Order data not found', 404));
  const updated = await OrdersData.update(req.params.id, req.body);
  res.status(200).json({ success: true, data: updated });
});

exports.deleteOrdersData = asyncHandler(async (req, res, next) => {
  const item = await OrdersData.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!item) return next(new ErrorResponse('Order data not found', 404));
  await OrdersData.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Deleted' });
});

exports.getOrdersDataStats = asyncHandler(async (req, res, next) => {
  const [total, pending, processing, delivered, cancelled] = await Promise.all([
    OrdersData.countByOwner(req.user.id),
    OrdersData.countByOwner(req.user.id, 'pending'),
    OrdersData.countByOwner(req.user.id, 'processing'),
    OrdersData.countByOwner(req.user.id, 'delivered'),
    OrdersData.countByOwner(req.user.id, 'cancelled'),
  ]);
  res.status(200).json({ success: true, data: { total, pending, processing, delivered, cancelled } });
});
