const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Order = require('../../../models/Order');
const Product = require('../../../models/Product');
const Customer = require('../../../models/Customer');
const Commission = require('../../../models/Commission');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');
const { createNotification } = require('../../shared/controllers/notificationController');

async function populateOrder(order) {
  if (!order) return null;
  const [customer, fso, items] = await Promise.all([
    order.customer_id ? Customer.findById(order.customer_id) : null,
    order.fieldSalesOfficer_id ? User.findById(order.fieldSalesOfficer_id) : null,
    Order.getItems(order.id),
  ]);
  return {
    ...order,
    customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone, email: customer.email, companyName: customer.companyName } : null,
    fieldSalesOfficer: fso ? { id: fso.id, name: fso.name, email: fso.email, employeeId: fso.employeeId } : null,
    items,
  };
}

exports.getOrders = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, paymentStatus, customer, fieldSalesOfficer, startDate, endDate, sort = '-created_at', search } = req.query;
  const conditions = ['client_id = ?'];
  const params = [req.user.id];

  if (status) { conditions.push('status = ?'); params.push(status); }
  if (paymentStatus) { conditions.push('paymentStatus = ?'); params.push(paymentStatus); }
  if (customer) { conditions.push('customer_id = ?'); params.push(customer); }
  if (fieldSalesOfficer) { conditions.push('fieldSalesOfficer_id = ?'); params.push(fieldSalesOfficer); }
  if (startDate) { conditions.push('created_at >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(endDate); }
  if (search) {
    conditions.push('(orderNumber LIKE ? OR customer_id IN (SELECT id FROM customers WHERE name LIKE ?))');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [orders, total] = await Promise.all([
    Order.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Order.count(whereClause, params),
  ]);

  const populatedOrders = await Promise.all(orders.map(o => populateOrder(o)));
  res.status(200).json({ success: true, count: populatedOrders.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: populatedOrders });
});

exports.getOrder = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') { conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id); }

  const order = await Order.findOne(conditions.join(' AND '), params);
  if (!order) return next(new ErrorResponse('Order not found', 404));

  const [customer, fso, client, items] = await Promise.all([
    order.customer_id ? Customer.findById(order.customer_id) : null,
    order.fieldSalesOfficer_id ? User.findById(order.fieldSalesOfficer_id) : null,
    order.client_id ? User.findById(order.client_id) : null,
    Order.getItems(order.id),
  ]);

  const enrichedItems = await Promise.all(items.map(async (item) => {
    if (item.product_id) {
      const product = await Product.findById(item.product_id);
      return { ...item, product: product ? { id: product.id, name: product.name, sku: product.sku, images: product.images, price: product.price } : null };
    }
    return item;
  }));

  res.status(200).json({
    success: true, data: {
      ...order,
      customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone, email: customer.email, companyName: customer.companyName, addresses: customer.addresses } : null,
      fieldSalesOfficer: fso ? { id: fso.id, name: fso.name, email: fso.email, employeeId: fso.employeeId, phone: fso.phone } : null,
      client: client ? { id: client.id, name: client.name, company_name: client.company_name, company_phone: client.company_phone, company_email: client.company_email } : null,
      items: enrichedItems,
    }
  });
});

exports.createOrder = asyncHandler(async (req, res, next) => {
  const { customer: customerId, items, shippingAddress, billingAddress, notes, internalNotes, discount = 0, discountType = 'fixed', shippingCost = 0, paymentMethod, fieldSalesOfficer, source = 'web', expectedDeliveryDate } = req.body;

  const customerDoc = await Customer.findOne('id = ? AND client_id = ?', [customerId, req.user.id]);
  if (!customerDoc) return next(new ErrorResponse('Customer not found', 404));

  const processedItems = [];
  let subtotal = 0;
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) return next(new ErrorResponse(`Product ${item.product} not found`, 404));
    if (product.trackInventory && product.stock < item.quantity) return next(new ErrorResponse(`Insufficient stock for ${product.name}`, 400));

    const price = item.price || product.price;
    const taxRate = item.taxRate || product.taxRate || 0;
    const itemTotal = price * item.quantity;
    const taxAmount = (itemTotal * taxRate) / 100;
    processedItems.push({
      product_id: product.id, variant: item.variant, name: product.name, sku: product.sku,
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

  let fsoId = fieldSalesOfficer;
  if (!fsoId && customerDoc.fieldSalesOfficer_id) fsoId = customerDoc.fieldSalesOfficer_id;
  let commissionRate = 0;
  if (fsoId) { const fso = await User.findById(fsoId); if (fso) commissionRate = fso.commissionRate || 0; }

  const orderData = {
    client_id: req.user.id, customer_id: customerId, fieldSalesOfficer_id: fsoId || null,
    subtotal, discount: discountAmount, discountType, taxAmount: taxTotal,
    shippingCost, total, commission_rate: commissionRate,
    commission_amount: commissionRate > 0 ? (total * commissionRate) / 100 : 0,
    shippingAddress, billingAddress: billingAddress || shippingAddress,
    notes, internalNotes, paymentMethod, source,
    expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : null,
    status: 'pending', paymentStatus: 'pending',
  };

  const order = await Order.createWithItems(orderData, processedItems);

  await Customer.updateStats(customerId);

  for (const item of processedItems) {
    const product = await Product.findById(item.product_id);
    if (product && product.trackInventory) {
      await Product.updateStock(product.id, -item.quantity);
    }
    await Product.incrementSales(item.product_id, item.price * item.quantity);
  }

  if (fsoId && commissionRate > 0) {
    const commissionData = {
      fieldSalesOfficer_id: fsoId, client_id: req.user.id, order_id: order.id,
      customer_id: customerId, orderAmount: total, commissionRate,
      commissionAmount: (total * commissionRate) / 100, status: 'pending',
    };
    const periodData = await Commission.setPeriod(commissionData);
    await Commission.create(periodData);
  }

  const populated = await populateOrder(order);
  createNotification({ recipient: req.user.id, sender: req.user.id, type: 'order_placed', title: 'New Order Created', message: `Order ${order.orderNumber} has been created successfully`, data: { orderId: order.id, orderNumber: order.orderNumber }, link: `/orders/${order.id}` }).catch(() => {});
  if (fsoId) createNotification({ recipient: fsoId, sender: req.user.id, type: 'order_placed', title: 'New Order Assigned', message: `Order ${order.orderNumber} has been assigned to you`, data: { orderId: order.id, orderNumber: order.orderNumber }, link: `/orders/${order.id}` }).catch(() => {});

  res.status(201).json({ success: true, data: populated });
});

exports.updateOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!order) return next(new ErrorResponse('Order not found', 404));
  if (!['draft', 'pending'].includes(order.status)) return next(new ErrorResponse('Cannot update order in current status', 400));

  const allowedUpdates = ['notes', 'internalNotes', 'customerNotes', 'shippingAddress', 'billingAddress', 'expectedDeliveryDate', 'shippingMethod', 'tags', 'discount', 'discountType', 'shippingCost'];
  const updates = {};
  allowedUpdates.forEach(field => { if (req.body[field] !== undefined) updates[field] = req.body[field]; });

  if (updates.discount !== undefined || updates.shippingCost !== undefined) {
    const discount = updates.discount !== undefined ? updates.discount : order.discount;
    const discountType = updates.discountType || order.discountType;
    const shippingCost = updates.shippingCost !== undefined ? updates.shippingCost : order.shippingCost;
    let discountAmount = discount;
    if (discountType === 'percentage') discountAmount = (order.subtotal * discount) / 100;
    updates.discount = discountAmount; updates.discountType = discountType; updates.shippingCost = shippingCost;
    updates.total = order.subtotal - discountAmount + order.taxAmount + shippingCost;
    if (order.commission_rate) updates.commission_amount = (updates.total * order.commission_rate) / 100;
  }

  await Order.update(req.params.id, updates);
  const updatedOrder = await Order.findById(req.params.id);
  const populated = await populateOrder(updatedOrder);
  res.status(200).json({ success: true, data: populated });
});

exports.updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status, notes, trackingNumber, trackingUrl } = req.body;
  const conditions = ['id = ?'];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('client_id = ?'); params.push(req.user.id); }
  else if (req.user.role === 'field_sales_officer') {
    conditions.push('fieldSalesOfficer_id = ?'); params.push(req.user.id);
    const allowedFsoStatuses = ['confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
    if (!allowedFsoStatuses.includes(status)) return next(new ErrorResponse('FSO cannot set this status', 403));
  }

  const order = await Order.findOne(conditions.join(' AND '), params);
  if (!order) return next(new ErrorResponse('Order not found', 404));

  await Order.updateStatus(order.id, status);

  const paymentStatusMap = {
    pending: 'pending',
    confirmed: 'partial',
    processing: 'partial',
    packed: 'partial',
    shipped: 'paid',
    out_for_delivery: 'paid',
    delivered: 'paid',
    completed: 'paid',
    cancelled: 'refunded',
    returned: 'refunded',
    refunded: 'refunded',
  };
  const newPaymentStatus = paymentStatusMap[status];
  if (newPaymentStatus && order.paymentStatus !== newPaymentStatus && order.paymentStatus !== 'refunded') {
    const pool = getPool();
    await pool.query('UPDATE orders SET paymentStatus = ?, updated_at = NOW() WHERE id = ?', [newPaymentStatus, order.id]);
    const paymentStatusToPayment = { pending: 'pending', partial: 'pending', paid: 'completed', refunded: 'refunded' };
    await pool.query('UPDATE payments SET status = ?, updated_at = NOW() WHERE order_id = ?', [paymentStatusToPayment[newPaymentStatus] || newPaymentStatus, order.id]).catch(() => {});
  }

  const updateData = {};
  if (trackingNumber) updateData.trackingNumber = trackingNumber;
  if (trackingUrl) updateData.trackingUrl = trackingUrl;
  if (notes) updateData.notes = notes;
  if (Object.keys(updateData).length > 0) await Order.update(order.id, updateData);

  const updatedOrder = await Order.findById(order.id);
  const populated = await populateOrder(updatedOrder);

  const statusMessages = { confirmed: 'Order has been confirmed', processing: 'Order is being processed', shipped: 'Order has been shipped', delivered: 'Order has been delivered', cancelled: 'Order has been cancelled' };
  const statusNotificationTypes = { confirmed: 'order_confirmed', shipped: 'order_shipped', delivered: 'order_delivered', cancelled: 'order_cancelled' };
  if (statusMessages[status]) createNotification({ recipient: order.client_id, sender: req.user.id, type: statusNotificationTypes[status] || 'order_placed', title: `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`, message: `Order ${order.orderNumber}: ${statusMessages[status]}`, data: { orderId: order.id, orderNumber: order.orderNumber, status }, link: `/orders/${order.id}` }).catch(() => {});

  res.status(200).json({ success: true, data: populated });
});

exports.cancelOrder = asyncHandler(async (req, res, next) => {
  const { reason } = req.body;
  const order = await Order.findOne('id = ? AND client_id = ?', [req.params.id, req.user.id]);
  if (!order) return next(new ErrorResponse('Order not found', 404));
  if (['delivered', 'completed', 'cancelled', 'refunded'].includes(order.status)) return next(new ErrorResponse('Cannot cancel order in current status', 400));

  const items = await Order.getItems(order.id);
  for (const item of items) {
    const product = await Product.findById(item.product_id);
    if (product && product.trackInventory) {
      const qtyToRestore = item.quantity - (item.fulfilledQuantity || 0);
      await Product.updateStock(product.id, qtyToRestore);
      await Product.pool.query(
        'UPDATE products SET totalSold = totalSold - ?, totalRevenue = totalRevenue - ? WHERE id = ?',
        [qtyToRestore, item.price * qtyToRestore, product.id]
      );
    }
  }

  await Order.updateStatus(order.id, 'cancelled');
  await Order.update(order.id, { cancelReason: reason || 'Cancelled by client' });

  await Customer.updateStats(order.customer_id);

  const pool = getPool();
  await pool.query("UPDATE commissions SET status = 'cancelled' WHERE order_id = ? AND status = 'pending'", [order.id]);

  const updatedOrder = await Order.findById(order.id);
  res.status(200).json({ success: true, message: 'Order cancelled successfully', data: updatedOrder });
});

exports.getOrderStats = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const pool = getPool();
  const conditions = ['client_id = ?'];
  const params = [req.user.id];
  if (startDate) { conditions.push('created_at >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('created_at <= ?'); params.push(endDate); }
  const whereClause = conditions.join(' AND ');

  const [stats] = await pool.query(`
    SELECT
      COUNT(*) as totalOrders,
      COALESCE(SUM(total), 0) as totalRevenue,
      COALESCE(AVG(total), 0) as avgOrderValue,
      COALESCE(SUM(CASE WHEN status IN ('draft', 'pending') THEN 1 ELSE 0 END), 0) as pendingOrders,
      COALESCE(SUM(CASE WHEN status IN ('confirmed', 'processing', 'packed') THEN 1 ELSE 0 END), 0) as confirmedOrders,
      COALESCE(SUM(CASE WHEN status IN ('shipped', 'out_for_delivery') THEN 1 ELSE 0 END), 0) as shippedOrders,
      COALESCE(SUM(CASE WHEN status IN ('delivered', 'completed') THEN 1 ELSE 0 END), 0) as deliveredOrders,
      COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) as cancelledOrders,
      COALESCE(SUM(CASE WHEN paymentStatus = 'paid' THEN 1 ELSE 0 END), 0) as paidOrders,
      COALESCE(SUM(CASE WHEN paymentStatus IN ('pending', 'partial') THEN 1 ELSE 0 END), 0) as pendingPaymentOrders
    FROM orders WHERE ${whereClause}
  `, params);

  const [statusBreakdown] = await pool.query(`
    SELECT status, COUNT(*) as count, SUM(total) as total
    FROM orders WHERE ${whereClause}
    GROUP BY status ORDER BY count DESC
  `, params);

  const [monthlyTrend] = await pool.query(`
    SELECT YEAR(created_at) as year, MONTH(created_at) as month, COUNT(*) as count, SUM(total) as revenue
    FROM orders WHERE ${whereClause}
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY year ASC, month ASC LIMIT 12
  `, params);

  const topCustomerConditions = conditions.map(c => c.replace('client_id = ?', 'o.client_id = ?'));
  const topCustomerWhere = topCustomerConditions.join(' AND ');
  const [topCustomers] = await pool.query(`
    SELECT o.customer_id as _id, COUNT(*) as orderCount, SUM(o.total) as totalSpent,
           c.name, c.phone, c.companyName
    FROM orders o LEFT JOIN customers c ON o.customer_id = c.id
    WHERE ${topCustomerWhere}
    GROUP BY o.customer_id, c.name, c.phone, c.companyName
    ORDER BY totalSpent DESC LIMIT 10
  `, params);

  res.status(200).json({ success: true, data: { overview: stats[0] || { totalOrders: 0, totalRevenue: 0, avgOrderValue: 0, pendingOrders: 0, confirmedOrders: 0, shippedOrders: 0, deliveredOrders: 0, cancelledOrders: 0, paidOrders: 0, pendingPaymentOrders: 0 }, statusBreakdown, monthlyTrend, topCustomers } });
});

exports.getFsoOrders = asyncHandler(async (req, res, next) => {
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

  const [orders, total] = await Promise.all([
    Order.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Order.count(whereClause, params),
  ]);

  const populatedOrders = await Promise.all(orders.map(async (o) => {
    const populated = await populateOrder(o);
    const client = o.client_id ? await User.findById(o.client_id) : null;
    populated.client = client ? { id: client.id, name: client.name, company_name: client.company_name, company_phone: client.company_phone } : null;
    return populated;
  }));

  res.status(200).json({ success: true, count: populatedOrders.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: populatedOrders });
});
