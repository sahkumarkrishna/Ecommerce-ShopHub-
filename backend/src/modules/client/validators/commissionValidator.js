const { body } = require('express-validator');

exports.approveValidation = [
  body('notes').optional().isString(),
];

exports.rejectValidation = [
  body('reason').trim().notEmpty().withMessage('Rejection reason is required'),
];

exports.payValidation = [
  body('paymentReference').optional().isString(),
  body('paymentMethod').optional().isIn(['cash', 'bank_transfer', 'upi', 'cheque', 'card', 'other']).withMessage('Invalid payment method'),
  body('notes').optional().isString(),
];

exports.bulkApproveValidation = [
  body('ids').isArray({ min: 1 }).withMessage('Commission IDs array required'),
  body('notes').optional().isString(),
];

exports.bulkPayValidation = [
  body('ids').isArray({ min: 1 }).withMessage('Commission IDs array required'),
  body('paymentReference').optional().isString(),
  body('paymentMethod').optional().isIn(['cash', 'bank_transfer', 'upi', 'cheque', 'card', 'other']).withMessage('Invalid payment method'),
  body('notes').optional().isString(),
];
