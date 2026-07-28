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
  const addresses = await Customer.getAddresses(customer.id);

  let savedPaymentMethods = [];
  try { savedPaymentMethods = typeof user.savedPaymentMethods === 'string' ? JSON.parse(user.savedPaymentMethods) : (user.savedPaymentMethods || []); } catch { savedPaymentMethods = []; }

  let defaultShippingAddress = null;
  try { defaultShippingAddress = typeof user.defaultShippingAddress === 'string' ? JSON.parse(user.defaultShippingAddress) : user.defaultShippingAddress; } catch { defaultShippingAddress = null; }

  res.status(200).json({
    success: true,
    data: {
      ...stripPassword(user),
      savedPaymentMethods,
      defaultShippingAddress,
      customerProfile: customer,
      addresses,
    },
  });
});

exports.updateProfile = asyncHandler(async (req, res, next) => {
  const allowedFields = ['name', 'email', 'avatar', 'phone', 'dateOfBirth', 'gender', 'savedPaymentMethods', 'defaultShippingAddress'];
  const updates = {};
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      if ((field === 'savedPaymentMethods' || field === 'defaultShippingAddress') && typeof req.body[field] === 'object') {
        updates[field] = JSON.stringify(req.body[field]);
      } else {
        updates[field] = req.body[field];
      }
    }
  });

  const user = await User.update(req.user.id, updates);

  const customerUpdates = {};
  if (updates.name !== undefined) customerUpdates.name = updates.name;
  if (updates.email !== undefined) customerUpdates.email = updates.email;
  if (updates.phone !== undefined) customerUpdates.phone = updates.phone;
  if (Object.keys(customerUpdates).length > 0) {
    const customer = await findOrCreateCustomer(user);
    await Customer.update(customer.id, customerUpdates);
  }

  let savedPaymentMethods = [];
  try { savedPaymentMethods = typeof user.savedPaymentMethods === 'string' ? JSON.parse(user.savedPaymentMethods) : (user.savedPaymentMethods || []); } catch { savedPaymentMethods = []; }

  let defaultShippingAddress = null;
  try { defaultShippingAddress = typeof user.defaultShippingAddress === 'string' ? JSON.parse(user.defaultShippingAddress) : user.defaultShippingAddress; } catch { defaultShippingAddress = null; }

  res.status(200).json({ success: true, data: { ...stripPassword(user), savedPaymentMethods, defaultShippingAddress } });
});

exports.changePassword = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ErrorResponse('Customer not found', 404));

  const isMatch = await User.matchPassword(req.body.currentPassword, user.password);
  if (!isMatch) return next(new ErrorResponse('Current password is incorrect', 401));

  await User.updatePassword(user.id, req.body.newPassword);
  res.status(200).json({ success: true, message: 'Password changed successfully' });
});

exports.addSavedPaymentMethod = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ErrorResponse('Customer not found', 404));

  let methods = [];
  try { methods = typeof user.savedPaymentMethods === 'string' ? JSON.parse(user.savedPaymentMethods) : (user.savedPaymentMethods || []); } catch { methods = []; }

  const newMethod = {
    id: `pm_${Date.now()}`,
    type: req.body.type,
    last4: req.body.last4 || '',
    brand: req.body.brand || '',
    upiId: req.body.upiId || '',
    label: req.body.label || '',
    isDefault: methods.length === 0 ? true : (req.body.isDefault || false),
  };

  if (newMethod.isDefault) {
    methods = methods.map(m => ({ ...m, isDefault: false }));
  }
  methods.push(newMethod);

  await User.update(req.user.id, { savedPaymentMethods: JSON.stringify(methods) });
  res.status(201).json({ success: true, data: methods });
});

exports.deleteSavedPaymentMethod = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ErrorResponse('Customer not found', 404));

  let methods = [];
  try { methods = typeof user.savedPaymentMethods === 'string' ? JSON.parse(user.savedPaymentMethods) : (user.savedPaymentMethods || []); } catch { methods = []; }

  const idx = methods.findIndex(m => m.id === req.params.methodId);
  if (idx === -1) return next(new ErrorResponse('Payment method not found', 404));

  const wasDefault = methods[idx].isDefault;
  methods.splice(idx, 1);
  if (wasDefault && methods.length > 0) methods[0].isDefault = true;

  await User.update(req.user.id, { savedPaymentMethods: JSON.stringify(methods) });
  res.status(200).json({ success: true, data: methods });
});

exports.setDefaultPaymentMethod = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ErrorResponse('Customer not found', 404));

  let methods = [];
  try { methods = typeof user.savedPaymentMethods === 'string' ? JSON.parse(user.savedPaymentMethods) : (user.savedPaymentMethods || []); } catch { methods = []; }

  methods = methods.map(m => ({ ...m, isDefault: m.id === req.params.methodId }));
  await User.update(req.user.id, { savedPaymentMethods: JSON.stringify(methods) });
  res.status(200).json({ success: true, data: methods });
});

exports.setDefaultShippingAddress = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ErrorResponse('Customer not found', 404));

  const customer = await findOrCreateCustomer(user);
  const addresses = await Customer.getAddresses(customer.id);
  const addr = addresses.find(a => a.id === parseInt(req.params.addressId));
  if (!addr) return next(new ErrorResponse('Address not found', 404));

  await User.update(req.user.id, { defaultShippingAddress: JSON.stringify(addr) });
  res.status(200).json({ success: true, data: addr });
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
    name: req.body.name || req.body.recipientName || req.body.fullName || '',
    phone: req.body.phone || '',
    email: req.body.email || '',
    addressLine1: req.body.addressLine1 || req.body.addressLine || req.body.street || '',
    addressLine2: req.body.addressLine2 || '',
    city: req.body.city || '',
    state: req.body.state || '',
    postalCode: req.body.postalCode || req.body.pincode || req.body.zipCode || '',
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
  const fieldMap = {
    recipientName: 'name', fullName: 'name',
    addressLine: 'addressLine1',
    pincode: 'postalCode', zipCode: 'postalCode',
  };
  const allowedFields = ['type', 'name', 'phone', 'email', 'addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country', 'isDefault'];
  Object.keys(req.body).forEach(key => {
    const dbField = fieldMap[key] || key;
    if (allowedFields.includes(dbField) && req.body[key] !== undefined) {
      updates[dbField] = req.body[key];
    }
  });

  if (Object.keys(updates).length > 0) {
    const keys = Object.keys(updates);
    const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
    const values = keys.map(k => updates[k]);
    values.push(addressId);
    await Order.pool.query(`UPDATE customer_addresses SET ${setClause} WHERE id = ?`, values);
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
  const { items, shippingAddress, notes, paymentMethod, paymentDetails, source = 'web', couponCode } = req.body;

  const customerDoc = await findOrCreateCustomer(req.user);

  if (!items || items.length === 0) return next(new ErrorResponse('Order must contain at least one item', 400));

  const processedItems = [];
  let subtotal = 0;
  let ownerId = null;
  for (const item of items) {
    const product = await Product.findById(item.product_id || item.product);
    if (!product) return next(new ErrorResponse(`Product ${item.product_id || item.product} not found`, 404));
    if (product.trackInventory && product.stock < item.quantity) return next(new ErrorResponse(`Insufficient stock for ${product.name}`, 400));
    if (!ownerId && product.owner_id) ownerId = product.owner_id;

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
  const deliveryFee = subtotal >= 499 ? 0 : 49;
  const packagingFee = 69;

  let couponDiscount = 0;
  if (couponCode) {
    const code = couponCode.toUpperCase();
    if (code === 'FIRST100') couponDiscount = 100;
    else if (code === 'FLAT10') couponDiscount = Math.round(subtotal * 0.10);
    else if (code === 'FREESHIP') couponDiscount = deliveryFee;
  }

  const total = subtotal + taxTotal + deliveryFee + packagingFee - couponDiscount;

  const orderNumber = await Order.generateOrderNumber();

  const orderData = {
    orderNumber,
    client_id: ownerId || customerDoc.client_id || null,
    customer_id: customerDoc.id,
    fieldSalesOfficer_id: customerDoc.fieldSalesOfficer_id || null,
    subtotal,
    taxAmount: taxTotal,
    deliveryFee,
    packagingFee,
    couponDiscount,
    couponCode: couponCode || null,
    total,
    shippingAddress: shippingAddress ? JSON.stringify(shippingAddress) : null,
    paymentMethod: paymentMethod || null,
    paymentDetails: paymentDetails ? JSON.stringify(paymentDetails) : null,
    source,
    notes,
    status: 'pending',
  };

  const order = await Order.createWithItems(orderData, processedItems);

  const paymentStatus = paymentMethod === 'card' && paymentDetails?.status === 'success' ? 'completed' : 'pending';
  const paymentMethodDb = paymentMethod === 'cash_on_delivery' ? 'cash_on_delivery' : (paymentMethod || 'other');
  await Order.pool.query(
    `INSERT INTO payments (order_id, user_id, client_id, amount, method, status, gateway, metadata, paidAt)
     VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, ${paymentStatus === 'completed' ? 'NOW()' : 'NULL'})`,
    [
      order.id,
      req.user.id,
      ownerId || customerDoc.client_id || 0,
      total,
      paymentMethodDb,
      paymentStatus,
      paymentDetails ? JSON.stringify(paymentDetails) : null,
    ]
  );

  await Customer.updateStats(customerDoc.id);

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
  if (req.params.id === 'read-all') {
    await Notification.markAllAsRead(req.user.id);
    return res.status(200).json({ success: true, message: 'All notifications marked as read' });
  }
  const [existing] = await Notification.pool.query(
    'SELECT id FROM notifications WHERE id = ? AND recipient_id = ?',
    [parseInt(req.params.id), req.user.id]
  );
  if (!existing.length) return next(new ErrorResponse('Notification not found', 404));

  await Notification.markAsRead(parseInt(req.params.id));
  const notification = await Notification.findById(parseInt(req.params.id));
  res.status(200).json({ success: true, data: notification });
});

// ============================================================
// CUSTOMER DASHBOARD STATS
// ============================================================
exports.getDashboardStats = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const { getPool } = require('../../../config/db');
  const pool = getPool();

  const [[totalPaymentsRow]] = await pool.query(
    "SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total FROM orders WHERE customer_id = ? AND paymentStatus = 'paid'",
    [customer.id]
  );
  const [[cancelledTotalRow]] = await pool.query(
    "SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE customer_id = ? AND status = 'cancelled'",
    [customer.id]
  );
  const [[codPaymentsRow]] = await pool.query(
    "SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total FROM orders WHERE customer_id = ? AND paymentMethod IN ('cash_on_delivery', 'cod')",
    [customer.id]
  );
  const [[cardPaymentsRow]] = await pool.query(
    "SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total FROM orders WHERE customer_id = ? AND paymentMethod = 'card'",
    [customer.id]
  );
  const [[totalOrdersRow]] = await pool.query(
    'SELECT COUNT(*) as count FROM orders WHERE customer_id = ?',
    [customer.id]
  );
  const [[activeOrdersRow]] = await pool.query(
    "SELECT COUNT(*) as count FROM orders WHERE customer_id = ? AND status IN ('pending','processing','shipped','out_for_delivery')",
    [customer.id]
  );

  res.status(200).json({
    success: true,
    data: {
      totalPayments: { count: totalPaymentsRow.count, total: totalPaymentsRow.total },
      cancelledTotal: cancelledTotalRow.total,
      codPayments: { count: codPaymentsRow.count, total: codPaymentsRow.total },
      cardPayments: { count: cardPaymentsRow.count, total: cardPaymentsRow.total },
      totalOrders: totalOrdersRow.count,
      activeOrders: activeOrdersRow.count,
    },
  });
});

// ============================================================
// CUSTOMER ACTIVITY FEED
// ============================================================
exports.getActivity = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const { limit = 50 } = req.query;
  const limitNum = parseInt(limit, 10);
  const pool = Order.pool;

  let orders = [];
  let payments = [];
  let notifications = [];

  try {
    [orders] = await pool.query(
      `SELECT id, orderNumber, status, total, paymentMethod, paymentStatus, created_at, updated_at,
              shippedAt, deliveredAt, cancelledAt, cancelReason
       FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT ?`,
      [customer.id, limitNum]
    );
  } catch (e) { orders = []; }

  try {
    [payments] = await pool.query(
      `SELECT id, order_id, amount, method, status, created_at
       FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
      [req.user.id, limitNum]
    );
  } catch (e) { payments = []; }

  try {
    [notifications] = await pool.query(
      `SELECT id, type, title, message, created_at
       FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC LIMIT ?`,
      [req.user.id, limitNum]
    );
  } catch (e) { notifications = []; }

  const activity = [];

  for (const order of orders) {
    activity.push({
      id: `order_created_${order.id}`,
      type: 'order',
      title: 'Order Placed',
      message: `Order #${order.orderNumber} placed for ₹${Number(order.total).toLocaleString()}`,
      created_at: order.created_at,
      amount: Number(order.total),
      status: order.status,
    });

    if (order.paymentStatus === 'paid') {
      activity.push({
        id: `payment_${order.id}`,
        type: 'payment',
        title: 'Payment Received',
        message: `Payment of ₹${Number(order.total).toLocaleString()} for Order #${order.orderNumber}`,
        created_at: order.created_at,
        amount: Number(order.total),
        status: 'paid',
      });
    }

    if (order.shippedAt) {
      activity.push({
        id: `shipped_${order.id}`,
        type: 'order',
        title: 'Order Shipped',
        message: `Order #${order.orderNumber} has been shipped`,
        created_at: order.shippedAt,
        status: 'shipped',
      });
    }

    if (order.deliveredAt) {
      activity.push({
        id: `delivered_${order.id}`,
        type: 'order',
        title: 'Order Delivered',
        message: `Order #${order.orderNumber} delivered successfully`,
        created_at: order.deliveredAt,
        status: 'delivered',
      });
    }

    if (order.cancelledAt) {
      activity.push({
        id: `cancelled_${order.id}`,
        type: 'order',
        title: 'Order Cancelled',
        message: `Order #${order.orderNumber} was cancelled${order.cancelReason ? `: ${order.cancelReason}` : ''}`,
        created_at: order.cancelledAt,
        amount: Number(order.total),
        status: 'cancelled',
      });
    }
  }

  for (const payment of payments) {
    activity.push({
      id: `payment_record_${payment.id}`,
      type: 'payment',
      title: 'Payment Recorded',
      message: `Payment of ₹${Number(payment.amount).toLocaleString()} via ${payment.method || 'card'}${payment.reference ? ` (Ref: ${payment.reference})` : ''}`,
      created_at: payment.created_at,
      amount: Number(payment.amount),
      status: payment.status,
    });
  }

  if (req.user.lastLogin) {
    activity.push({
      id: 'login_last',
      type: 'auth',
      title: 'Login',
      message: 'Logged into your account',
      created_at: req.user.lastLogin,
    });
  }

  for (const n of notifications) {
    const t = n.type || '';
    let type = 'product';
    if (t.startsWith('order')) type = 'order';
    else if (t.startsWith('payment')) type = 'payment';
    else if (t.startsWith('refund') || t.startsWith('return')) type = 'refund';
    else if (t === 'system' || t === 'custom') type = 'auth';
    activity.push({
      id: `notif_${n.id}`,
      type,
      title: n.title || 'Notification',
      message: n.message || '',
      created_at: n.created_at,
    });
  }

  activity.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  res.status(200).json({
    success: true,
    count: activity.length,
    data: activity.slice(0, limitNum),
  });
});

// ============================================================
// CUSTOMER RETURNS
// ============================================================
exports.getMyReturns = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const { page = 1, limit = 20, status } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  let where = 'rr.customer_id = ?';
  const params = [customer.id];
  if (status) {
    where += ' AND rr.status = ?';
    params.push(status);
  }

  const [returns] = await Order.pool.query(
    `SELECT rr.*, o.orderNumber
     FROM return_requests rr
     LEFT JOIN orders o ON rr.order_id = o.id
     WHERE ${where}
     ORDER BY rr.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const [countRows] = await Order.pool.query(
    `SELECT COUNT(*) AS total FROM return_requests rr WHERE ${where}`,
    params
  );
  const total = countRows[0].total;

  for (const ret of returns) {
    try {
      const [items] = await Order.pool.query(
        'SELECT * FROM return_items WHERE returnRequest_id = ?',
        [ret.id]
      );
      ret.items = items;
      ret.order = { orderNumber: ret.orderNumber, id: ret.order_id };
    } catch { ret.items = []; }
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

exports.cancelReturn = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const returnId = parseInt(req.params.id);

  const [existing] = await Order.pool.query(
    'SELECT id, status FROM return_requests WHERE id = ? AND customer_id = ?',
    [returnId, customer.id]
  );
  if (!existing.length) return next(new ErrorResponse('Return request not found', 404));
  if (existing[0].status !== 'pending') {
    return next(new ErrorResponse('Only pending return requests can be cancelled', 400));
  }

  await Order.pool.query(
    "UPDATE return_requests SET status = 'cancelled', cancelledAt = NOW() WHERE id = ?",
    [returnId]
  );

  res.status(200).json({ success: true, message: 'Return request cancelled' });
});

// ============================================================
// CUSTOMER REPORT
// ============================================================
exports.getCustomerReport = asyncHandler(async (req, res, next) => {
  const customer = await findOrCreateCustomer(req.user);
  const { getPool } = require('../../../config/db');
  const pool = getPool();
  const cid = customer.id;

  const [
    [overviewRow],
    [monthlyRows],
    [statusRows],
    [paymentMethodRows],
    [topProductsRows],
    [recentOrdersRows],
    [returnStatsRow],
    [spendingByMonthRows],
    [orderFrequencyRows],
  ] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) as totalOrders,
        COALESCE(SUM(total), 0) as totalSpent,
        COALESCE(AVG(total), 0) as avgOrderValue,
        COUNT(CASE WHEN status = 'delivered' OR status = 'completed' THEN 1 END) as deliveredOrders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelledOrders,
        COUNT(CASE WHEN status IN ('pending','processing','shipped','out_for_delivery') THEN 1 END) as activeOrders,
        COUNT(CASE WHEN paymentStatus = 'paid' THEN 1 END) as paidOrders,
        COALESCE(SUM(CASE WHEN status = 'cancelled' THEN total ELSE 0 END), 0) as cancelledValue,
        MIN(created_at) as firstOrderDate,
        MAX(created_at) as lastOrderDate
      FROM orders WHERE customer_id = ?
    `, [cid]),
    pool.query(`
      SELECT YEAR(created_at) as year, MONTH(created_at) as month,
        COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue
      FROM orders WHERE customer_id = ?
      GROUP BY YEAR(created_at), MONTH(created_at)
      ORDER BY year DESC, month DESC LIMIT 12
    `, [cid]),
    pool.query(`
      SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as total
      FROM orders WHERE customer_id = ?
      GROUP BY status ORDER BY count DESC
    `, [cid]),
    pool.query(`
      SELECT paymentMethod, COUNT(*) as count, COALESCE(SUM(total), 0) as total
      FROM orders WHERE customer_id = ? AND paymentMethod IS NOT NULL
      GROUP BY paymentMethod ORDER BY count DESC
    `, [cid]),
    pool.query(`
      SELECT oi.product_id, oi.name, SUM(oi.quantity) as totalQty, SUM(oi.total) as totalSpent, COUNT(DISTINCT oi.order_id) as orderCount
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE o.customer_id = ?
      GROUP BY oi.product_id, oi.name
      ORDER BY totalSpent DESC LIMIT 10
    `, [cid]),
    pool.query(`
      SELECT o.id, o.orderNumber, o.total, o.status, o.paymentStatus, o.paymentMethod, o.created_at,
        cu.name as client_name
      FROM orders o
      LEFT JOIN users cl ON o.client_id = cl.id
      LEFT JOIN customers cu ON o.customer_id = cu.id
      WHERE o.customer_id = ?
      ORDER BY o.created_at DESC LIMIT 5
    `, [cid]),
    pool.query(`
      SELECT COUNT(*) as totalReturns, COUNT(CASE WHEN status = 'completed' THEN 1 END) as completedReturns,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pendingReturns,
        COALESCE(SUM(totalRefundAmount), 0) as totalRefundAmount
      FROM return_requests WHERE customer_id = ?
    `, [cid]),
    pool.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') as month,
        COALESCE(SUM(total), 0) as spending
      FROM orders WHERE customer_id = ? AND status != 'cancelled'
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
    `, [cid]),
    pool.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as orderCount
      FROM orders WHERE customer_id = ?
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
    `, [cid]),
  ]);

  const overview = overviewRow[0] || {};
  const monthly = (monthlyRows || []).map(r => ({
    year: r.year, month: r.month, orders: r.orders, revenue: Number(r.revenue),
  }));
  const byStatus = (statusRows || []).map(r => ({
    status: r.status, count: r.count, total: Number(r.total),
  }));
  const byPaymentMethod = (paymentMethodRows || []).map(r => ({
    method: r.paymentMethod, count: r.count, total: Number(r.total),
  }));
  const topProducts = (topProductsRows || []).map(r => ({
    productId: r.product_id, name: r.name, totalQty: r.totalQty,
    totalSpent: Number(r.totalSpent), orderCount: r.orderCount,
  }));
  const recentOrders = (recentOrdersRows || []).map(r => ({
    id: r.id, orderNumber: r.orderNumber, total: Number(r.total),
    status: r.status, paymentStatus: r.paymentStatus, paymentMethod: r.paymentMethod,
    created_at: r.created_at,
  }));
  const returns = returnStatsRow[0] || {};
  const spendingTrend = (spendingByMonthRows || []).map(r => ({
    month: r.month, spending: Number(r.spending),
  }));
  const orderFrequency = (orderFrequencyRows || []).map(r => ({
    month: r.month, orders: r.orderCount,
  }));

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalOrders: overview.totalOrders || 0,
        totalSpent: Number(overview.totalSpent) || 0,
        avgOrderValue: Number(overview.avgOrderValue) || 0,
        deliveredOrders: overview.deliveredOrders || 0,
        cancelledOrders: overview.cancelledOrders || 0,
        activeOrders: overview.activeOrders || 0,
        paidOrders: overview.paidOrders || 0,
        cancelledValue: Number(overview.cancelledValue) || 0,
        firstOrderDate: overview.firstOrderDate,
        lastOrderDate: overview.lastOrderDate,
      },
      monthly,
      byStatus,
      byPaymentMethod,
      topProducts,
      recentOrders,
      returns: {
        totalReturns: returns.totalReturns || 0,
        completedReturns: returns.completedReturns || 0,
        pendingReturns: returns.pendingReturns || 0,
        totalRefundAmount: Number(returns.totalRefundAmount) || 0,
      },
      spendingTrend,
      orderFrequency,
    },
  });
});
