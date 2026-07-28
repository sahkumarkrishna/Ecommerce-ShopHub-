const ProductTracking = require('../../../models/ProductTracking');
const Order = require('../../../models/Order');
const Product = require('../../../models/Product');
const Customer = require('../../../models/Customer');
const ErrorResponse = require('../../../utils/errorResponse');
const asyncHandler = require('../../../utils/asyncHandler');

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

// @desc    Create a tracking event
// @route   POST /api/v1/tracking
// @access  Private (admin, client, fso)
exports.createTrackingEvent = asyncHandler(async (req, res, next) => {
  const {
    entityType, entityId, event, title, description,
    metadata, trackingNumber, isPublic, order, product,
  } = req.body;

  const trackingEvent = await ProductTracking.create({
    entityType,
    entityId,
    order_id: order || (entityType === 'order' ? entityId : undefined),
    product_id: product || (entityType === 'product' ? entityId : undefined),
    client_id: req.user.role === 'client' ? req.user.id : req.body.client_id,
    fieldSalesOfficer_id: req.user.role === 'field_sales_officer' ? req.user.id : req.body.fieldSalesOfficer_id,
    customer_id: req.body.customer_id,
    event,
    status: getEventStatus(event),
    title,
    description,
    metadata,
    performedBy_id: req.user.id,
    performedByRole: req.user.role,
    trackingNumber,
    isPublic: isPublic !== undefined ? isPublic : isPublicEvent(event),
  });

  res.status(201).json({
    success: true,
    data: trackingEvent,
  });
});

// @desc    Get all tracking events (admin/client)
// @route   GET /api/v1/tracking
// @access  Private (admin, super_admin, client)
exports.getTrackingEvents = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, entityType, event, search, startDate, endDate, client_id, fieldSalesOfficer_id } = req.query;

  const conditions = [];
  const params = [];

  if (req.user.role === 'client') {
    conditions.push('client_id = ?');
    params.push(req.user.id);
  }

  if (entityType) { conditions.push('entityType = ?'); params.push(entityType); }
  if (event) { conditions.push('event = ?'); params.push(event); }
  if (client_id) { conditions.push('client_id = ?'); params.push(client_id); }
  if (fieldSalesOfficer_id) { conditions.push('fieldSalesOfficer_id = ?'); params.push(fieldSalesOfficer_id); }

  if (startDate) { conditions.push('created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(new Date(endDate)); }

  if (search) {
    conditions.push('(title LIKE ? OR description LIKE ? OR trackingNumber LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const where = conditions.length > 0 ? conditions.join(' AND ') : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const total = await ProductTracking.countDocuments(where, params);
  const events = await ProductTracking.find(where, params, { orderBy: 'created_at DESC', limit: limitNum, offset: skip });

  res.status(200).json({
    success: true,
    data: events,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

// @desc    Get tracking events for an entity
// @route   GET /api/v1/tracking/entity/:entityType/:entityId
// @access  Private
exports.getEntityTracking = asyncHandler(async (req, res, next) => {
  const { entityType, entityId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const total = await ProductTracking.countDocuments({ entityType, entityId: parseInt(entityId) });
  const events = await ProductTracking.find({ entityType, entityId: parseInt(entityId) }, [], { orderBy: 'created_at DESC', limit: limitNum, offset: skip });

  res.status(200).json({
    success: true,
    data: events,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

// @desc    Get tracking by tracking number (public/customer)
// @route   GET /api/v1/tracking/track/:trackingNumber
// @access  Public
exports.trackByNumber = asyncHandler(async (req, res, next) => {
  const { trackingNumber } = req.params;

  const events = await ProductTracking.find(
    { trackingNumber, isPublic: true },
    [],
    { orderBy: 'created_at DESC' }
  );

  if (!events.length) {
    return next(new ErrorResponse('No tracking information found for this number', 404));
  }

  res.status(200).json({
    success: true,
    data: events,
  });
});

// @desc    Get FSO tracking events
// @route   GET /api/v1/tracking/fso
// @access  Private (field_sales_officer)
exports.getFsoTracking = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, entityType, event, search } = req.query;

  const conditions = ['fieldSalesOfficer_id = ?'];
  const params = [req.user.id];

  if (entityType) { conditions.push('entityType = ?'); params.push(entityType); }
  if (event) { conditions.push('event = ?'); params.push(event); }
  if (search) {
    conditions.push('(title LIKE ? OR description LIKE ? OR trackingNumber LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const where = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const total = await ProductTracking.countDocuments(where, params);
  const events = await ProductTracking.find(where, params, { orderBy: 'created_at DESC', limit: limitNum, offset: skip });

  const Order = require('../../../models/Order');
  const Product = require('../../../models/Product');
  const User = require('../../../models/User');

  const enriched = await Promise.all(events.map(async (e) => {
    const result = { ...e };
    if (e.entityType === 'order' && e.entityId) {
      const order = await Order.findById(e.entityId);
      result.order = order ? { orderNumber: order.orderNumber } : null;
    }
    if (e.entityType === 'product' && e.entityId) {
      const product = await Product.findById(e.entityId);
      result.product = product ? { name: product.name } : null;
    }
    if (e.performedBy_id) {
      const user = await User.findById(e.performedBy_id);
      result.performedBy = user ? { name: user.name } : null;
    }
    return result;
  }));

  res.status(200).json({
    success: true,
    data: enriched,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

// @desc    Get customer's order tracking (public-facing)
// @route   GET /api/v1/tracking/customer/orders/:orderId
// @access  Private (customer)
exports.getCustomerOrderTracking = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.orderId);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  if (req.user.role === 'customer') {
    const customer = await findOrCreateCustomer(req.user);
    if (String(order.customer_id) !== String(customer.id)) {
      return next(new ErrorResponse('Not authorized', 403));
    }
  }

  const events = await ProductTracking.find(
    {
      entityType: 'order',
      entityId: parseInt(req.params.orderId),
      isPublic: true,
    },
    [],
    { orderBy: 'created_at ASC' }
  );

  res.status(200).json({
    success: true,
    data: {
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        trackingNumber: order.trackingNumber,
        shippedAt: order.shippedAt,
        deliveredAt: order.deliveredAt,
        expectedDeliveryDate: order.expectedDeliveryDate,
        created_at: order.created_at,
        total: order.total,
      },
      events,
    },
  });
});

// @desc    Get tracking stats
// @route   GET /api/v1/tracking/stats
// @access  Private (admin, client)
exports.getTrackingStats = asyncHandler(async (req, res, next) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const thirtyDayConds = [];
  const thirtyDayParams = [];
  if (req.user.role === 'client') {
    thirtyDayConds.push('client_id = ?');
    thirtyDayParams.push(req.user.id);
  }
  thirtyDayConds.push('created_at >= ?');
  thirtyDayParams.push(thirtyDaysAgo);

  const thirtyDayWhere = thirtyDayConds.join(' AND ');
  const thirtyDayEvents = await ProductTracking.find(thirtyDayWhere, thirtyDayParams);

  const statsMap = {};
  for (const evt of thirtyDayEvents) {
    const key = `${evt.entityType}|${evt.event}`;
    if (!statsMap[key]) {
      statsMap[key] = { entityType: evt.entityType, event: evt.event, count: 0 };
    }
    statsMap[key].count++;
  }
  const stats = Object.values(statsMap).sort((a, b) => a.entityType.localeCompare(b.entityType) || b.count - a.count);

  const matchConds = [];
  const matchParams = [];
  if (req.user.role === 'client') {
    matchConds.push('client_id = ?');
    matchParams.push(req.user.id);
  }
  const matchWhere = matchConds.length > 0 ? matchConds.join(' AND ') : '';

  const recentActivity = await ProductTracking.find(matchWhere, matchParams, { orderBy: 'created_at DESC', limit: 10 });

  const totalEvents = await ProductTracking.countDocuments(matchWhere, matchParams);

  const todayStart = new Date(new Date().setHours(0, 0, 0, 0));
  const todayConds = [];
  const todayParams = [];
  if (req.user.role === 'client') {
    todayConds.push('client_id = ?');
    todayParams.push(req.user.id);
  }
  todayConds.push('created_at >= ?');
  todayParams.push(todayStart);
  const todayWhere = todayConds.join(' AND ');
  const todayResults = await ProductTracking.find(todayWhere, todayParams);
  const todayEvents = todayResults.length;

  res.status(200).json({
    success: true,
    data: {
      totalEvents,
      todayEvents,
      stats,
      recentActivity,
    },
  });
});

// @desc    Delete a tracking event
// @route   DELETE /api/v1/tracking/:id
// @access  Private (super_admin, admin)
exports.deleteTrackingEvent = asyncHandler(async (req, res, next) => {
  const event = await ProductTracking.findById(req.params.id);

  if (!event) {
    return next(new ErrorResponse('Tracking event not found', 404));
  }

  await ProductTracking.delete(event.id);

  res.status(200).json({
    success: true,
    data: {},
  });
});

function getEventStatus(event) {
  const successEvents = ['approved', 'activated', 'order_delivered', 'order_completed', 'payment_received', 'refund_processed'];
  const warningEvents = ['stock_decreased', 'price_changed', 'order_shipped', 'order_out_for_delivery', 'order_processing'];
  const errorEvents = ['rejected', 'deactivated', 'order_cancelled', 'order_returned', 'payment_failed'];

  if (successEvents.includes(event)) return 'success';
  if (warningEvents.includes(event)) return 'warning';
  if (errorEvents.includes(event)) return 'error';
  return 'info';
}

function isPublicEvent(event) {
  return [
    'order_placed', 'order_confirmed', 'order_processing', 'order_packed',
    'order_shipped', 'order_out_for_delivery', 'order_delivered', 'order_completed',
    'order_cancelled', 'tracking_added', 'tracking_updated',
  ].includes(event);
}
