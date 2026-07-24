const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Payment = require('../../../models/Payment');
const Order = require('../../../models/Order');
const { createNotification } = require('../controllers/notificationController');

let stripeInstance = null;
const getStripe = () => {
  if (!stripeInstance && process.env.STRIPE_SECRET_KEY) {
    stripeInstance = require('stripe')(process.env.STRIPE_SECRET_KEY);
  }
  return stripeInstance;
};

exports.confirmStripePayment = asyncHandler(async (req, res, next) => {
  const stripe = getStripe();
  if (!stripe) {
    return next(new ErrorResponse('Stripe is not configured', 503));
  }

  const { paymentIntentId, paymentId } = req.body;

  if (!paymentIntentId || !paymentId) {
    return next(new ErrorResponse('paymentIntentId and paymentId are required', 400));
  }

  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (!paymentIntent) {
    return next(new ErrorResponse('Payment intent not found', 404));
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    return next(new ErrorResponse('Payment record not found', 404));
  }

  if (paymentIntent.status === 'succeeded') {
    await Payment.update(payment.id, {
      status: 'completed',
      gatewayPaymentId: paymentIntent.payment_method,
      paidAt: new Date(),
    });

    await Order.update(payment.order_id, {
      paymentStatus: 'paid',
      paidAt: new Date(),
    });

    createNotification({
      recipient: payment.client_id,
      sender: payment.user_id,
      type: 'payment_received',
      title: 'Payment Received',
      message: `Stripe payment of ₹${payment.amount} confirmed`,
      data: { paymentId: payment.id, orderId: payment.order_id },
    }).catch(() => {});
  } else if (paymentIntent.status === 'requires_payment_method' || paymentIntent.status === 'canceled') {
    await Payment.update(payment.id, {
      status: 'failed',
      failureReason: paymentIntent.status,
    });
  }

  const updatedPayment = await Payment.findById(payment.id);

  res.status(200).json({
    success: true,
    data: {
      status: paymentIntent.status,
      payment: updatedPayment,
    },
  });
});

exports.stripeWebhook = asyncHandler(async (req, res) => {
  const stripe = getStripe();
  if (!stripe) {
    return res.status(200).json({ received: true, message: 'Webhook not configured' });
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return res.status(200).json({ received: true, message: 'Webhook not configured' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const payment = await Payment.findOne({ gatewayOrderId: paymentIntent.id });
    if (payment && payment.status !== 'completed') {
      await Payment.update(payment.id, {
        status: 'completed',
        gatewayPaymentId: paymentIntent.payment_method,
        paidAt: new Date(),
      });
      await Order.update(payment.order_id, {
        paymentStatus: 'paid',
        paidAt: new Date(),
      });
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data.object;
    const payment = await Payment.findOne({ gatewayOrderId: paymentIntent.id });
    if (payment && payment.status !== 'failed') {
      await Payment.update(payment.id, {
        status: 'failed',
        failureReason: paymentIntent.last_payment_error?.message || 'Payment failed',
        failedAt: new Date(),
      });
    }
  }

  res.status(200).json({ received: true });
});
