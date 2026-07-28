const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const ReturnRequest = require('../../../models/ReturnRequest');
const Order = require('../../../models/Order');
const Customer = require('../../../models/Customer');
const Product = require('../../../models/Product');
const Commission = require('../../../models/Commission');

function toOrderBy(sort) {
  if (!sort) return 'created_at DESC';
  const desc = sort.startsWith('-');
  let field = desc ? sort.slice(1) : sort;
  const columnMap = { createdAt: 'created_at' };
  const column = columnMap[field] || field;
  return `${column} ${desc ? 'DESC' : 'ASC'}`;
}

async function findOrCreateCustomer(user) {
  let customer = await Customer.findOne({ phone: user.phone });
  if (!customer) {
    customer = await Customer.create({
      name: user.name,
      email: user.email,
      phone: user.phone,
      status: 'active',
      source: 'online',
    });
  }
  return customer;
}

async function getReturnItemsGrouped(returnIds) {
  if (!returnIds.length) return {};
  const [rows] = await ReturnRequest.pool.query(
    'SELECT * FROM return_items WHERE returnRequest_id IN (?)',
    [returnIds]
  );
  const map = {};
  for (const row of rows) {
    if (!map[row.returnRequest_id]) map[row.returnRequest_id] = [];
    map[row.returnRequest_id].push(row);
  }
  return map;
}

async function enrichReturnDetail(ret) {
  if (!ret) return null;
  if (ret.order_id) {
    ret.order = await Order.findById(ret.order_id);
    if (ret.order) {
      ret.order.items = await Order.getItems(ret.order.id);
    }
  }
  if (ret.customer_id) {
    ret.customer = await Customer.findById(ret.customer_id);
  }
  if (ret.requestedBy_id) {
    const [rows] = await ReturnRequest.pool.query(
      'SELECT id, name, email FROM users WHERE id = ?',
      [ret.requestedBy_id]
    );
    ret.requestedBy = rows[0] || null;
  }
  ret.items = await ReturnRequest.getItems(ret.id);
  for (const item of ret.items) {
    if (item.product_id) {
      item.product = await Product.findById(item.product_id);
    }
  }
  return ret;
}

// @desc    Request return/refund (customer)
// @route   POST /api/v1/customer/returns
// @access  Private (customer)
exports.createReturnRequest = asyncHandler(async (req, res, next) => {
  const { orderId, items, type = 'return', reason, additionalNotes } = req.body;

  if (!orderId || !items || !items.length || !reason) {
    return next(new ErrorResponse('orderId, items, and reason are required', 400));
  }

  const order = await Order.findById(orderId);
  if (!order) return next(new ErrorResponse('Order not found', 404));

  const customerDoc = await findOrCreateCustomer(req.user);

  if (!['delivered', 'completed'].includes(order.status)) {
    return next(new ErrorResponse('Returns can only be requested for delivered or completed orders', 400));
  }

  const orderItems = await Order.getItems(orderId);

  const processedItems = [];
  let totalRefund = 0;
  for (const item of items) {
    const orderItem = orderItems.find(oi => oi.id === item.orderItemId);
    if (!orderItem) return next(new ErrorResponse(`Order item ${item.orderItemId} not found`, 404));

    const maxReturn = orderItem.quantity - (orderItem.returnedQuantity || 0);
    if (item.quantity > maxReturn) {
      return next(new ErrorResponse(`Cannot return more than ${maxReturn} of ${orderItem.name}`, 400));
    }

    processedItems.push({
      product_id: orderItem.product_id,
      name: orderItem.name,
      sku: orderItem.sku,
      quantity: item.quantity,
      price: orderItem.price,
      reason: item.reason || 'other',
      description: item.description || '',
      condition: item.condition || 'unopened',
    });
    totalRefund += orderItem.price * item.quantity;
  }

  const returnReq = await ReturnRequest.createWithItems(
    {
      order_id: orderId,
      customer_id: customerDoc.id,
      client_id: order.client_id,
      requestedBy_id: req.user.id,
      type,
      reason,
      additionalNotes,
      totalRefundAmount: totalRefund,
    },
    processedItems
  );

  for (const item of items) {
    await Order.pool.query(
      'UPDATE order_items SET returnedQuantity = COALESCE(returnedQuantity, 0) + ? WHERE id = ? AND order_id = ?',
      [item.quantity, item.orderItemId, orderId]
    );
  }

  res.status(201).json({ success: true, data: returnReq });
});

// @desc    Get customer's return requests
// @route   GET /api/v1/customer/returns
// @access  Private (customer)
exports.getMyReturns = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-createdAt' } = req.query;
  const customerDoc = await findOrCreateCustomer(req.user);

  const query = { customer_id: customerDoc.id };
  if (status) query.status = status;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const [returns, total] = await Promise.all([
    ReturnRequest.find(query, {}, { orderBy: toOrderBy(sort), limit: limitNum, offset: skip }),
    ReturnRequest.count(query),
  ]);

  const returnIds = returns.map(r => r.id);
  const itemsByReturn = await getReturnItemsGrouped(returnIds);
  const orderIds = [...new Set(returns.map(r => r.order_id).filter(Boolean))];
  const orders = orderIds.length ? await Order.find({ id: { $in: orderIds } }) : [];
  const orderMap = new Map(orders.map(o => [o.id, o]));

  for (const ret of returns) {
    ret.items = itemsByReturn[ret.id] || [];
    if (ret.order_id) ret.order = orderMap.get(ret.order_id) || null;
  }

  res.status(200).json({
    success: true,
    count: returns.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: returns,
  });
});

// @desc    Get single return request
// @route   GET /api/v1/customer/returns/:id
// @access  Private (customer)
exports.getReturnRequest = asyncHandler(async (req, res, next) => {
  const customerDoc = await findOrCreateCustomer(req.user);
  const ret = await ReturnRequest.findOne({ id: parseInt(req.params.id, 10), customer_id: customerDoc.id });
  if (!ret) return next(new ErrorResponse('Return request not found', 404));

  await enrichReturnDetail(ret);

  res.status(200).json({ success: true, data: ret });
});

// @desc    Cancel return request (customer, only if pending)
// @route   PUT /api/v1/customer/returns/:id/cancel
// @access  Private (customer)
exports.cancelReturnRequest = asyncHandler(async (req, res, next) => {
  const customerDoc = await findOrCreateCustomer(req.user);
  const ret = await ReturnRequest.findOne({ id: parseInt(req.params.id, 10), customer_id: customerDoc.id });
  if (!ret) return next(new ErrorResponse('Return request not found', 404));
  if (ret.status !== 'pending') return next(new ErrorResponse('Can only cancel pending return requests', 400));

  const order = await Order.findById(ret.order_id);
  if (order) {
    const returnItems = await ReturnRequest.getItems(ret.id);
    const orderItems = await Order.getItems(order.id);
    for (const item of returnItems) {
      const orderItem = orderItems.find(i => String(i.product_id) === String(item.product_id));
      if (orderItem) {
        await Order.pool.query(
          'UPDATE order_items SET returnedQuantity = GREATEST(0, COALESCE(returnedQuantity, 0) - ?) WHERE id = ?',
          [item.quantity, orderItem.id]
        );
      }
    }
  }

  await ReturnRequest.update(ret.id, { status: 'cancelled', cancelledAt: new Date() });
  const updated = await ReturnRequest.findById(ret.id);

  res.status(200).json({ success: true, data: updated });
});

// ============================================================
// ADMIN / CLIENT RETURN MANAGEMENT
// ============================================================

// @desc    List all return requests (admin/client)
// @route   GET /api/v1/returns
// @access  Private (admin, client)
exports.listReturns = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, type, sort = '-createdAt', search } = req.query;

  const query = {};
  if (req.user.role === 'client') {
    query.client_id = req.user.id;
  } else if (req.user.role === 'field_sales_officer') {
    const [fsoCustomers] = await Customer.pool.query(
      'SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]
    );
    if (!fsoCustomers.length) {
      return res.status(200).json({ success: true, count: 0, total: 0, totalPages: 1, currentPage: 1, data: [] });
    }
    query.customer_id = { $in: fsoCustomers.map(c => c.id) };
  }
  if (status) query.status = status;
  if (type) query.type = type;
  if (search) {
    query.$or = [
      { returnNumber: { $regex: search } },
      { reason: { $regex: search } },
    ];
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const [returns, total] = await Promise.all([
    ReturnRequest.find(query, {}, { orderBy: toOrderBy(sort), limit: limitNum, offset: skip }),
    ReturnRequest.count(query),
  ]);

  const returnIds = returns.map(r => r.id);
  const itemsByReturn = await getReturnItemsGrouped(returnIds);

  const orderIds = [...new Set(returns.map(r => r.order_id).filter(Boolean))];
  const customerIds = [...new Set(returns.map(r => r.customer_id).filter(Boolean))];
  const requestedByIds = [...new Set(returns.map(r => r.requestedBy_id).filter(Boolean))];

  const [orders, customers, users] = await Promise.all([
    orderIds.length ? Order.find({ id: { $in: orderIds } }) : [],
    customerIds.length ? Customer.find({ id: { $in: customerIds } }) : [],
    requestedByIds.length ? ReturnRequest.pool.query(
      'SELECT id, name, email FROM users WHERE id IN (?)',
      [requestedByIds]
    ).then(([rows]) => rows) : [],
  ]);

  const orderMap = new Map(orders.map(o => [o.id, o]));
  const customerMap = new Map(customers.map(c => [c.id, c]));
  const userMap = new Map(users.map(u => [u.id, u]));

  for (const ret of returns) {
    ret.items = itemsByReturn[ret.id] || [];
    if (ret.order_id) ret.order = orderMap.get(ret.order_id) || null;
    if (ret.customer_id) ret.customer = customerMap.get(ret.customer_id) || null;
    if (ret.requestedBy_id) ret.requestedBy = userMap.get(ret.requestedBy_id) || null;
  }

  res.status(200).json({
    success: true,
    count: returns.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: returns,
  });
});

// @desc    Get single return request (admin/client)
// @route   GET /api/v1/returns/:id
// @access  Private (admin, client)
exports.getReturn = asyncHandler(async (req, res, next) => {
  const query = { id: parseInt(req.params.id, 10) };
  if (req.user.role === 'client') query.client_id = req.user.id;
  else if (req.user.role === 'field_sales_officer') {
    const [fsoCustomers] = await Customer.pool.query(
      'SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]
    );
    if (!fsoCustomers.length) return next(new ErrorResponse('Return request not found', 404));
    query.customer_id = { $in: fsoCustomers.map(c => c.id) };
  }

  const ret = await ReturnRequest.findOne(query);
  if (!ret) return next(new ErrorResponse('Return request not found', 404));

  await enrichReturnDetail(ret);

  res.status(200).json({ success: true, data: ret });
});

// @desc    Approve return request
// @route   PUT /api/v1/returns/:id/approve
// @access  Private (admin, client)
exports.approveReturn = asyncHandler(async (req, res, next) => {
  const query = { id: parseInt(req.params.id, 10), status: 'pending' };
  if (req.user.role === 'client') query.client_id = req.user.id;
  else if (req.user.role === 'field_sales_officer') {
    const [fsoCustomers] = await Customer.pool.query(
      'SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]
    );
    query.customer_id = { $in: fsoCustomers.map(c => c.id) };
  }

  const ret = await ReturnRequest.findOne(query);
  if (!ret) return next(new ErrorResponse('Pending return request not found', 404));

  await ReturnRequest.update(ret.id, {
    status: 'approved',
    approvedAt: new Date(),
    adminNotes: req.body.adminNotes || '',
  });
  const updated = await ReturnRequest.findById(ret.id);

  const { createNotification } = require('../../shared/controllers/notificationController');
  createNotification({
    recipient: ret.requestedBy_id,
    sender: req.user.id,
    type: 'return_approved',
    title: 'Return Request Approved',
    message: `Your return request ${ret.returnNumber} has been approved. Please ship the items back.`,
    data: { returnId: ret.id, returnNumber: ret.returnNumber },
  }).catch(() => {});

  res.status(200).json({ success: true, data: updated });
});

// @desc    Reject return request
// @route   PUT /api/v1/returns/:id/reject
// @access  Private (admin, client)
exports.rejectReturn = asyncHandler(async (req, res, next) => {
  const query = { id: parseInt(req.params.id, 10), status: 'pending' };
  if (req.user.role === 'client') query.client_id = req.user.id;
  else if (req.user.role === 'field_sales_officer') {
    const [fsoCustomers] = await Customer.pool.query(
      'SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]
    );
    query.customer_id = { $in: fsoCustomers.map(c => c.id) };
  }

  const ret = await ReturnRequest.findOne(query);
  if (!ret) return next(new ErrorResponse('Pending return request not found', 404));

  if (!req.body.rejectionReason) return next(new ErrorResponse('Rejection reason is required', 400));

  await ReturnRequest.update(ret.id, {
    status: 'rejected',
    rejectedAt: new Date(),
    rejectionReason: req.body.rejectionReason,
    adminNotes: req.body.adminNotes || '',
  });
  const updated = await ReturnRequest.findById(ret.id);

  const { createNotification } = require('../../shared/controllers/notificationController');
  createNotification({
    recipient: ret.requestedBy_id,
    sender: req.user.id,
    type: 'return_rejected',
    title: 'Return Request Rejected',
    message: `Your return request ${ret.returnNumber} has been rejected. Reason: ${req.body.rejectionReason}`,
    data: { returnId: ret.id, returnNumber: ret.returnNumber },
  }).catch(() => {});

  res.status(200).json({ success: true, data: updated });
});

// @desc    Mark return as received
// @route   PUT /api/v1/returns/:id/receive
// @access  Private (admin, client)
exports.receiveReturn = asyncHandler(async (req, res, next) => {
  const query = { id: parseInt(req.params.id, 10), status: { $in: ['approved', 'return_shipped'] } };
  if (req.user.role === 'client') query.client_id = req.user.id;
  else if (req.user.role === 'field_sales_officer') {
    const [fsoCustomers] = await Customer.pool.query(
      'SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]
    );
    query.customer_id = { $in: fsoCustomers.map(c => c.id) };
  }

  const ret = await ReturnRequest.findOne(query);
  if (!ret) return next(new ErrorResponse('Return request not found or not in receivable status', 404));

  const updateData = {
    status: 'return_received',
    returnReceivedAt: new Date(),
  };
  if (req.body.adminNotes) updateData.adminNotes = req.body.adminNotes;
  await ReturnRequest.update(ret.id, updateData);

  const returnItems = await ReturnRequest.getItems(ret.id);
  for (const item of returnItems) {
    const product = await Product.findById(item.product_id);
    if (product && product.trackInventory) {
      await Product.update(product.id, {
        stock: product.stock + item.quantity,
        totalSold: Math.max(0, product.totalSold - item.quantity),
        totalRevenue: Math.max(0, product.totalRevenue - item.price * item.quantity),
      });
    }
  }

  const updated = await ReturnRequest.findById(ret.id);
  res.status(200).json({ success: true, data: updated });
});

// @desc    Process refund
// @route   PUT /api/v1/returns/:id/process-refund
// @access  Private (admin)
exports.processRefund = asyncHandler(async (req, res, next) => {
  const ret = await ReturnRequest.findOne({ id: parseInt(req.params.id, 10), status: 'return_received' });
  if (!ret) return next(new ErrorResponse('Return request not found or not received', 404));

  const updateData = {
    status: 'refund_processed',
    refundProcessedAt: new Date(),
    totalRefundAmount: req.body.refundAmount || ret.totalRefundAmount,
  };
  if (req.body.adminNotes) updateData.adminNotes = req.body.adminNotes;
  await ReturnRequest.update(ret.id, updateData);

  const order = await Order.findById(ret.order_id);
  if (order) {
    const orderItems = await Order.getItems(order.id);
    const allReturned = orderItems.every(item => (item.returnedQuantity || 0) >= item.quantity);
    const refundAmount = (order.refundAmount || 0) + (req.body.refundAmount || ret.totalRefundAmount);
    const orderUpdate = {
      refundAmount,
      refundedAt: new Date(),
    };
    if (allReturned) {
      orderUpdate.status = 'refunded';
      orderUpdate.paymentStatus = 'refunded';
    } else {
      orderUpdate.paymentStatus = 'partial';
    }
    await Order.update(order.id, orderUpdate);
  }

  await Commission.updateWhere(
    'order_id = ? AND status = ?',
    { status: 'cancelled' },
    [ret.order_id, 'pending']
  );

  const updated = await ReturnRequest.findById(ret.id);

  const { createNotification } = require('../../shared/controllers/notificationController');
  createNotification({
    recipient: ret.requestedBy_id,
    sender: req.user.id,
    type: 'refund_processed',
    title: 'Refund Processed',
    message: `Refund of ₹${updated.totalRefundAmount} for return ${ret.returnNumber} has been processed.`,
    data: { returnId: ret.id, returnNumber: ret.returnNumber },
  }).catch(() => {});

  res.status(200).json({ success: true, data: updated });
});

// @desc    Complete return
// @route   PUT /api/v1/returns/:id/complete
// @access  Private (admin, client)
exports.completeReturn = asyncHandler(async (req, res, next) => {
  const query = { id: parseInt(req.params.id, 10), status: 'refund_processed' };
  if (req.user.role === 'client') query.client_id = req.user.id;
  else if (req.user.role === 'field_sales_officer') {
    const [fsoCustomers] = await Customer.pool.query(
      'SELECT id FROM customers WHERE fieldSalesOfficer_id = ?', [req.user.id]
    );
    query.customer_id = { $in: fsoCustomers.map(c => c.id) };
  }

  const ret = await ReturnRequest.findOne(query);
  if (!ret) return next(new ErrorResponse('Return request not found or not yet refunded', 404));

  await ReturnRequest.update(ret.id, { status: 'completed', completedAt: new Date() });
  const updated = await ReturnRequest.findById(ret.id);

  res.status(200).json({ success: true, data: updated });
});
