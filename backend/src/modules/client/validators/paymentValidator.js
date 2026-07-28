const { body } = require('express-validator');

exports.createRazorpayOrderValidation = [
  body('orderId').isInt({ min: 1 }).withMessage('Valid order ID required'),
];

exports.verifyRazorpayValidation = [
  body('razorpayOrderId').notEmpty().withMessage('Razorpay order ID required'),
  body('razorpayPaymentId').notEmpty().withMessage('Razorpay payment ID required'),
  body('razorpaySignature').notEmpty().withMessage('Razorpay signature required'),
  body('paymentId').isInt({ min: 1 }).withMessage('Payment ID required'),
];

exports.createStripeIntentValidation = [
  body('orderId').isInt({ min: 1 }).withMessage('Valid order ID required'),
];

exports.manualPaymentValidation = [
  body('orderId').isInt({ min: 1 }).withMessage('Valid order ID required'),
  body('method').isIn(['cash', 'bank_transfer', 'upi', 'cheque', 'other']),
];

exports.refundValidation = [
  body('refundAmount').optional().isFloat({ min: 0 }),
  body('refundReason').optional().isString(),
];
