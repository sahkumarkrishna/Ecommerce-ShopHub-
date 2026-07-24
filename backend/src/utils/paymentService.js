const config = require('../config/env');

let razorpay = null;
let stripe = null;

const initializeRazorpay = () => {
  if (config.razorpay?.keyId && !razorpay) {
    const Razorpay = require('razorpay');
    razorpay = new Razorpay({
      key_id: config.razorpay.keyId,
      key_secret: config.razorpay.keySecret,
    });
  }
  return razorpay;
};

const initializeStripe = () => {
  if (config.stripe?.secretKey && !stripe) {
    const Stripe = require('stripe');
    stripe = new Stripe(config.stripe.secretKey);
  }
  return stripe;
};

const createRazorpayOrder = async (amount, currency = 'INR', receipt) => {
  const instance = initializeRazorpay();
  if (!instance) throw new Error('Razorpay not configured');

  const order = await instance.orders.create({
    amount: Math.round(amount * 100),
    currency,
    receipt,
  });
  return order;
};

const verifyRazorpayPayment = async (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
  const crypto = require('crypto');
  const keySecret = config.razorpay.keySecret;

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return expectedSignature === razorpaySignature;
};

const createStripePaymentIntent = async (amount, currency = 'usd', metadata = {}) => {
  const instance = initializeStripe();
  if (!instance) throw new Error('Stripe not configured');

  const paymentIntent = await instance.paymentIntents.create({
    amount: Math.round(amount * 100),
    currency,
    metadata,
  });
  return paymentIntent;
};

module.exports = {
  initializeRazorpay,
  initializeStripe,
  createRazorpayOrder,
  verifyRazorpayPayment,
  createStripePaymentIntent,
};
