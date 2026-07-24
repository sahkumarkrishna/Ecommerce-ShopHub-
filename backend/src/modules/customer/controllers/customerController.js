const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const User = require('../../../models/User');
const Customer = require('../../../models/Customer');
const Order = require('../../../models/Order');
const Product = require('../../../models/Product');
const Commission = require('../../../models/Commission');
const Notification = require('../../../models/Notification');

async function findOrCreateCustomer(user) {
  const phone = user.phone || user.phoneNumber || '';
  let customer = await Customer.findOne({ phone });
  if (!customer) {
    customer = await Customer.create({
      name: user.name,
      email: user.email,
      phone,
      status: 'active',
      source: 'online',
    });
  }
  return customer;
}

function stripPassword(user) {
  if (!user) return null;
  const { password, resetPasswordToken, resetPasswordExpire, ...safe } = user;
  return safe;
}

// ============================================================
// CUSTOMER PROFILE
// ============================================================

exports.getProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ErrorResponse('Customer not found', 404));

  const customer = await findOrCreateCustomer(user);

  res.status(200).json({
    success: true,
    data: { ...stripPassword(user), customerProfile: customer },
  });
});

exports.updateProfile = asyncHandler(async (req, res, next) => {
  const allowedFields = ['name', 'email', 'avatar', 'phone'];
  const updates = {};
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const user = await User.update(req.user.id, updates);
  res.status(200).json({ success: true, data: stripPassword(user) });
});

// ============================================================
// CUSTOMER ORDERS
// ============================================================

exports.getMyOrders = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, search } = req.query;
  const customer = await findOrCreateCustomer(req.user);

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  let where = 'o.customer_id = ?';
  const params = [customer.id];
  if (status) {
    where += ' AND o.status = ?';
    params.push(status);
  }
  if (search) {
    where += ' AND o.orderNumber LIKE ?';
    params.push(`%${search}%`);
  }

  const [orders] = await Order.pool.query(
    `SELECT o.*, u.name AS clientName
     FROM orders o
     LEFT JOIN users u ON o.client_id = u.id
     WHERE ${where}
     ORDER BY o.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const [countRows] = await Order.pool.query(
    `SELECT COUNT(*) AS total FROM orders o WHERE ${where}`,
    params
  );
  const total = countRows[0].total;

  // Attach items to each order
  for (const order of orders) {
    order.items = await Order.getItems(order.id);
  }

  res.status(200).json({
    success: true,
    count: orders.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: orders,
  });
});

exports.getOrder = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);

  const order = await Order.findOne({ id: parseInt(req.params.id), customer_id: customer.id });
  if (!order) return next(new ErrorResponse('Order not found', 404));

  order.items = await Order.getItems(order.id);

  // Fetch client info
  if (order.client_id) {
    const client = await User.findById(order.client_id);
    if (client) order.client = stripPassword(client);
  }
  // Fetch FSO info
  if (order.fieldSalesOfficer_id) {
    const fso = await User.findById(order.fieldSalesOfficer_id);
    if (fso) order.fieldSalesOfficer = stripPassword(fso);
  }

  res.status(200).json({ success: true, data: order });
});

// ============================================================
// CUSTOMER WISHLIST (via carts + wishlist_items tables)
// ============================================================

async function findOrCreateCart(userId) {
  const pool = Order.pool;
  const [existing] = await pool.query('SELECT id FROM carts WHERE user_id = ? LIMIT 1', [userId]);
  if (existing.length > 0) return existing[0].id;
  const [result] = await pool.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return result.insertId;
}

exports.getWishlist = asyncHandler(async (req, res, next) => {
  const [rows] = await Order.pool.query(
    `SELECT wi.*, p.name, p.price, p.compareAtPrice, p.stock, p.sku, p.images, p.status AS productStatus
     FROM wishlist_items wi
     JOIN carts c ON wi.cart_id = c.id
     LEFT JOIN products p ON wi.product_id = p.id
     WHERE c.user_id = ?
     ORDER BY wi.addedAt DESC`,
    [req.user.id]
  );
  res.status(200).json({ success: true, data: rows });
});

exports.addToWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.body;

  const product = await Product.findById(parseInt(productId));
  if (!product) return next(new ErrorResponse('Product not found', 404));

  const cartId = await findOrCreateCart(req.user.id);

  const [existing] = await Order.pool.query(
    'SELECT id FROM wishlist_items WHERE cart_id = ? AND product_id = ? LIMIT 1',
    [cartId, productId]
  );
  if (existing.length > 0) return next(new ErrorResponse('Product already in wishlist', 400));

  await Order.pool.query(
    'INSERT INTO wishlist_items (cart_id, product_id) VALUES (?, ?)',
    [cartId, productId]
  );

  const [rows] = await Order.pool.query(
    `SELECT wi.*, p.name, p.price, p.compareAtPrice, p.stock, p.sku, p.images, p.status AS productStatus
     FROM wishlist_items wi
     JOIN carts c ON wi.cart_id = c.id
     LEFT JOIN products p ON wi.product_id = p.id
     WHERE c.user_id = ?
     ORDER BY wi.addedAt DESC`,
    [req.user.id]
  );
  res.status(200).json({ success: true, data: rows });
});

exports.removeFromWishlist = asyncHandler(async (req, res, next) => {
  const cartId = await findOrCreateCart(req.user.id);
  await Order.pool.query(
    'DELETE FROM wishlist_items WHERE cart_id = ? AND product_id = ?',
    [cartId, req.params.productId]
  );

  const [rows] = await Order.pool.query(
    `SELECT wi.*, p.name, p.price, p.compareAtPrice, p.stock, p.sku, p.images, p.status AS productStatus
     FROM wishlist_items wi
     JOIN carts c ON wi.cart_id = c.id
     LEFT JOIN products p ON wi.product_id = p.id
     WHERE c.user_id = ?
     ORDER BY wi.addedAt DESC`,
    [req.user.id]
  );
  res.status(200).json({ success: true, data: rows });
});

// ============================================================
// CUSTOMER ADDRESSES
// ============================================================

exports.getAddresses = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const addresses = await Customer.getAddresses(customer.id);
  res.status(200).json({ success: true, data: addresses });
});

exports.addAddress = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);

  if (req.body.isDefault) {
    await Order.pool.query(
      'UPDATE customer_addresses SET isDefault = FALSE WHERE customer_id = ?',
      [customer.id]
    );
  }

  const address = await Customer.addAddress(customer.id, {
    type: req.body.type || 'both',
    name: req.body.name || req.body.fullName || '',
    phone: req.body.phone || '',
    email: req.body.email || '',
    addressLine1: req.body.addressLine1 || req.body.street || '',
    addressLine2: req.body.addressLine2 || '',
    city: req.body.city || '',
    state: req.body.state || '',
    postalCode: req.body.postalCode || req.body.zipCode || '',
    country: req.body.country || 'India',
    isDefault: req.body.isDefault || false,
  });

  const addresses = await Customer.getAddresses(customer.id);
  res.status(201).json({ success: true, data: addresses });
});

exports.updateAddress = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const addressId = parseInt(req.params.addressId);

  const [existing] = await Order.pool.query(
    'SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?',
    [addressId, customer.id]
  );
  if (!existing.length) return next(new ErrorResponse('Address not found', 404));

  if (req.body.isDefault) {
    await Order.pool.query(
      'UPDATE customer_addresses SET isDefault = FALSE WHERE customer_id = ?',
      [customer.id]
    );
  }

  const updates = {};
  const allowedFields = ['type', 'name', 'phone', 'email', 'addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country', 'isDefault'];
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  if (Object.keys(updates).length > 0) {
    await Customer.update(addressId, updates);
  }

  const addresses = await Customer.getAddresses(customer.id);
  res.status(200).json({ success: true, data: addresses });
});

exports.deleteAddress = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const addressId = parseInt(req.params.addressId);

  const [existing] = await Order.pool.query(
    'SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?',
    [addressId, customer.id]
  );
  if (!existing.length) return next(new ErrorResponse('Address not found', 404));

  await Order.pool.query('DELETE FROM customer_addresses WHERE id = ?', [addressId]);

  res.status(200).json({ success: true, message: 'Address deleted' });
});

// ============================================================
// CUSTOMER ORDER CREATION
// ============================================================

exports.createOrder = asyncHandler(async (req, res, next) => {
  const { items, shippingAddress, notes, paymentMethod, source = 'web' } = req.body;

  const customerDoc = await findOrCreateCustomer(req.user);

  if (!items || items.length === 0) return next(new ErrorResponse('Order must contain at least one item', 400));

  const processedItems = [];
  let subtotal = 0;
  for (const item of items) {
    const product = await Product.findById(item.product_id || item.product);
    if (!product) return next(new ErrorResponse(`Product ${item.product_id || item.product} not found`, 404));
    if (product.trackInventory && product.stock < item.quantity) return next(new ErrorResponse(`Insufficient stock for ${product.name}`, 400));

    const price = item.price || product.price;
    const taxRate = item.taxRate || product.taxRate || 0;
    const itemTotal = price * item.quantity;
    const taxAmount = (itemTotal * taxRate) / 100;
    processedItems.push({
      product_id: product.id,
      variant: item.variant ? JSON.stringify(item.variant) : null,
      name: product.name,
      sku: product.sku,
      price,
      compareAtPrice: product.compareAtPrice,
      quantity: item.quantity,
      discount: item.discount || 0,
      taxRate,
      taxAmount,
      total: itemTotal + taxAmount,
    });
    subtotal += itemTotal;
  }

  const taxTotal = processedItems.reduce((sum, item) => sum + item.taxAmount, 0);
  const total = subtotal + taxTotal;

  const orderNumber = await Order.generateOrderNumber();

  const orderData = {
    orderNumber,
    client_id: customerDoc.client_id || null,
    customer_id: customerDoc.id,
    fieldSalesOfficer_id: customerDoc.fieldSalesOfficer_id || null,
    subtotal,
    taxAmount: taxTotal,
    total,
    shippingAddress: shippingAddress || null,
    paymentMethod: paymentMethod || null,
    source,
    notes,
    status: 'pending',
  };

  const order = await Order.createWithItems(orderData, processedItems);

  // Update customer stats
  await Customer.updateStats(customerDoc.id);

  // Update product stock
  for (const item of processedItems) {
    const product = await Product.findById(item.product_id);
    if (product) {
      const stockUpdate = {};
      if (product.trackInventory) stockUpdate.stock = Math.max(0, product.stock - item.quantity);
      stockUpdate.totalSold = (product.totalSold || 0) + item.quantity;
      stockUpdate.totalRevenue = parseFloat(product.totalRevenue || 0) + (item.price * item.quantity);
      await Product.update(product.id, stockUpdate);
    }
  }

  // Fetch full order with items
  const fullOrder = await Order.findById(order.id);
  fullOrder.items = await Order.getItems(order.id);

  res.status(201).json({ success: true, data: fullOrder });
});

exports.cancelOrder = asyncHandler(async (req, res, next) => {
  const { reason } = req.body;
  const customerDoc = await findOrCreateCustomer(req.user);

  const order = await Order.findOne({ id: parseInt(req.params.id), customer_id: customerDoc.id });
  if (!order) return next(new ErrorResponse('Order not found', 404));
  if (['delivered', 'completed', 'cancelled', 'refunded'].includes(order.status)) {
    return next(new ErrorResponse('Cannot cancel order in current status', 400));
  }

  // Restore product stock
  const orderItems = await Order.getItems(order.id);
  for (const item of orderItems) {
    const product = await Product.findById(item.product_id);
    if (product && product.trackInventory) {
      const restoreQty = item.quantity - (item.fulfilledQuantity || 0);
      if (restoreQty > 0) {
        await Product.update(product.id, {
          stock: product.stock + restoreQty,
          totalSold: Math.max(0, (product.totalSold || 0) - restoreQty),
          totalRevenue: Math.max(0, parseFloat(product.totalRevenue || 0) - (item.price * restoreQty)),
        });
      }
    }
  }

  await Order.updateStatus(order.id, 'cancelled');
  await Order.update(order.id, { cancelReason: reason || 'Cancelled by customer' });

  await Customer.updateStats(customerDoc.id);

  await Commission.updateWhere(
    { order_id: order.id, status: 'pending' },
    { status: 'cancelled' }
  );

  if (order.client_id) {
    const { createNotification } = require('../../shared/controllers/notificationController');
    createNotification({
      recipient: order.client_id,
      sender: req.user.id,
      type: 'order_cancelled',
      title: 'Order Cancelled',
      message: `Order ${order.orderNumber} has been cancelled by the customer`,
      data: { orderId: order.id, orderNumber: order.orderNumber },
    }).catch(() => {});
  }

  res.status(200).json({ success: true, message: 'Order cancelled successfully', data: order });
});

// ============================================================
// CUSTOMER NOTIFICATIONS
// ============================================================

exports.getNotifications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.findByRecipient(req.user.id, { limit: limitNum, offset }),
    Notification.countDocuments('recipient_id = ?', [req.user.id]),
    Notification.getUnreadCount(req.user.id),
  ]);

  res.status(200).json({
    success: true,
    count: notifications.length,
    total,
    unreadCount,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: notifications,
  });
});

exports.markNotificationRead = asyncHandler(async (req, res, next) => {
  const [existing] = await Notification.pool.query(
    'SELECT id FROM notifications WHERE id = ? AND recipient_id = ?',
    [parseInt(req.params.id), req.user.id]
  );
  if (!existing.length) return next(new ErrorResponse('Notification not found', 404));

  await Notification.markAsRead(parseInt(req.params.id));
  const notification = await Notification.findById(parseInt(req.params.id));
  res.status(200).json({ success: true, data: notification });
});
