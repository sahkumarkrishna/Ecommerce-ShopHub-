const { body } = require('express-validator');

exports.refundValidation = [
  body('returnRequestId').isInt().withMessage('Return request ID is required'),
  body('orderId').isInt().withMessage('Order ID is required'),
  body('customerId').isInt().withMessage('Customer ID is required'),
  body('refundAmount').isFloat({ min: 0.01 }).withMessage('Refund amount must be positive'),
  body('refundMethod').isIn(['original_payment_method', 'bank_transfer', 'wallet', 'store_credit']).withMessage('Valid refund method required'),
  body('refundStatus').optional().isIn(['pending', 'processing', 'completed', 'failed', 'cancelled']),
  body('bankHolderName').optional().trim(),
  body('bankAccountNumber').optional().trim(),
  body('bankIfsc').optional().trim(),
  body('bankName').optional().trim(),
  body('transactionId').optional().trim(),
  body('refundReason').optional().trim(),
];
