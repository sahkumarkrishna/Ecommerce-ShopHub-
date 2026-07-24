const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Payment = require('../../../models/Payment');
const Order = require('../../../models/Order');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');
const { createRazorpayOrder, verifyRazorpayPayment, createStripePaymentIntent } = require('../../../utils/paymentService');
const { createNotification } = require('../../shared/controllers/notificationController');

exports.createRazorpayOrder = asyncHandler(async (req, res, next) => {
  const { orderId } = req.body;
  const order = await Order.findOne('id = ? AND client_id = ?', [orderId, req.user.id]);
  if (!order) return next(new ErrorResponse('Order not found', 404));
  if (order.paymentStatus === 'paid') return next(new ErrorResponse('Order already paid', 400));

  const razorpayOrder = await createRazorpayOrder(order.total, 'INR', order.orderNumber);
  const payment = await Payment.create({ order_id: order.id, user_id: req.user.id, client_id: req.user.id, amount: order.total, method: 'razorpay', gateway: 'razorpay', gatewayOrderId: razorpayOrder.id, status: 'pending' });
  res.status(200).json({ success: true, data: { orderId: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency, paymentId: payment.id } });
});

exports.verifyRazorpayPayment = asyncHandler(async (req, res, next) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, paymentId } = req.body;
  const isValid = await verifyRazorpayPayment(razorpayOrderId, razorpayPaymentId, razorpaySignature);
  if (!isValid) return next(new ErrorResponse('Payment verification failed', 400));

  const payment = await Payment.findById(paymentId);
  if (!payment) return next(new ErrorResponse('Payment not found', 404));

  await Payment.update(payment.id, {
    status: 'completed', gatewayPaymentId: razorpayPaymentId,
    gatewaySignature: razorpaySignature, paidAt: new Date(),
  });

  await Order.update(payment.order_id, { paymentStatus: 'paid', paidAt: new Date() });

  createNotification({ recipient: payment.client_id, sender: req.user.id, type: 'payment_received', title: 'Payment Received', message: `Payment of ₹${payment.amount} for order has been verified`, data: { paymentId: payment.id, orderId: payment.order_id } }).catch(() => {});

  const updatedPayment = await Payment.findById(payment.id);
  res.status(200).json({ success: true, message: 'Payment verified', data: updatedPayment });
});

exports.createStripeIntent = asyncHandler(async (req, res, next) => {
  const { orderId } = req.body;
  const order = await Order.findOne('id = ? AND client_id = ?', [orderId, req.user.id]);
  if (!order) return next(new ErrorResponse('Order not found', 404));
  if (order.paymentStatus === 'paid') return next(new ErrorResponse('Order already paid', 400));

  const intent = await createStripePaymentIntent(order.total, 'usd', { orderId: order.id.toString(), orderNumber: order.orderNumber });
  const payment = await Payment.create({ order_id: order.id, user_id: req.user.id, client_id: req.user.id, amount: order.total, method: 'stripe', gateway: 'stripe', gatewayOrderId: intent.id, status: 'pending' });
  res.status(200).json({ success: true, data: { clientSecret: intent.client_secret, paymentId: payment.id } });
});

exports.recordManualPayment = asyncHandler(async (req, res, next) => {
  const { orderId, method, amount, notes } = req.body;
  const order = await Order.findOne('id = ? AND client_id = ?', [orderId, req.user.id]);
  if (!order) return next(new ErrorResponse('Order not found', 404));

  const payment = await Payment.create({ order_id: order.id, user_id: req.user.id, client_id: req.user.id, amount: amount || order.total, method: method || 'cash', gateway: 'manual', status: 'completed', paidAt: new Date(), notes });

  const pool = getPool();
  const [totalPaid] = await pool.query(
    "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE order_id = ? AND status = 'completed'",
    [order.id]
  );
  const paid = totalPaid[0]?.total || 0;
  if (paid >= order.total) {
    await Order.update(order.id, { paymentStatus: 'paid', paidAt: new Date() });
  } else {
    await Order.update(order.id, { paymentStatus: 'partial' });
  }

  res.status(201).json({ success: true, data: payment });
});

exports.getOrderPayments = asyncHandler(async (req, res, next) => {
  const payments = await Payment.findByOrder(req.params.orderId);
  const enrichedPayments = await Promise.all(payments.map(async (p) => {
    const user = p.user_id ? await User.findById(p.user_id) : null;
    return { ...p, user: user ? { id: user.id, name: user.name, email: user.email } : null };
  }));
  res.status(200).json({ success: true, count: enrichedPayments.length, data: enrichedPayments });
});

exports.refundPayment = asyncHandler(async (req, res, next) => {
  const { refundAmount, refundReason } = req.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) return next(new ErrorResponse('Payment not found', 404));
  if (payment.status !== 'completed') return next(new ErrorResponse('Can only refund completed payments', 400));
  const amount = refundAmount || payment.amount;
  if (amount > payment.amount) return next(new ErrorResponse('Refund amount cannot exceed payment amount', 400));

  const updates = {
    status: amount === payment.amount ? 'refunded' : 'partially_refunded',
    refundAmount: amount, refundReason, refundedAt: new Date(),
  };
  await Payment.update(payment.id, updates);

  const updatedPayment = await Payment.findById(payment.id);
  createNotification({ recipient: payment.client_id, sender: req.user.id, type: 'refund_processed', title: 'Payment Refunded', message: `₹${amount} has been refunded${refundReason ? ': ' + refundReason : ''}`, data: { paymentId: payment.id, amount, refundReason } }).catch(() => {});
  res.status(200).json({ success: true, data: updatedPayment });
});

exports.getMyPayments = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status } = req.query;
  const conditions = ['client_id = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('status = ?'); params.push(status); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [payments, total] = await Promise.all([
    Payment.find(whereClause, params, { limit: limitNum, offset, orderBy: 'created_at DESC' }),
    Payment.count(whereClause, params),
  ]);

  const enrichedPayments = await Promise.all(payments.map(async (p) => {
    const order = p.order_id ? await Order.findById(p.order_id) : null;
    return { ...p, order: order ? { id: order.id, orderNumber: order.orderNumber, total: order.total } : null };
  }));

  res.status(200).json({ success: true, count: enrichedPayments.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: enrichedPayments });
});
