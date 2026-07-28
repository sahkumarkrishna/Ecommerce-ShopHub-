const { body } = require('express-validator');

exports.updateUserValidation = [
  body('role').optional().isIn(['client', 'field_sales_officer', 'admin', 'super_admin']),
  body('isActive').optional().isBoolean(),
  body('commissionRate').optional().isFloat({ min: 0, max: 100 }),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('phone').optional().matches(/^\+?[1-9]\d{9,14}$/).withMessage('Valid phone number required'),
  body('department').optional().trim(),
  body('employeeId').optional().trim(),
  body('company').optional().isObject(),
];

exports.updateProductStatusValidation = [
  body('status').isIn(['active', 'inactive', 'archived']),
  body('reason').optional().isString(),
];

exports.createUserValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').optional().matches(/^\+?[1-9]\d{9,14}$/).withMessage('Valid phone number required'),
  body('role').optional().isIn(['client', 'field_sales_officer', 'admin', 'super_admin']),
  body('commissionRate').optional().isFloat({ min: 0, max: 100 }),
];

exports.commissionActionValidation = [
  body('reason').optional().isString(),
  body('notes').optional().isString(),
  body('paymentReference').optional().isString(),
  body('paymentMethod').optional().isIn(['bank_transfer', 'upi', 'cash', 'cheque', 'other']),
];

exports.sendNotificationValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('recipient').optional().isInt({ min: 1 }).withMessage('Valid recipient ID required'),
  body('recipients').optional().isArray({ min: 1 }).withMessage('At least one recipient required'),
  body('type').optional().isIn([
    'order_placed', 'order_confirmed', 'order_shipped', 'order_delivered', 'order_cancelled',
    'payment_received', 'payment_failed', 'refund_processed',
    'commission_approved', 'commission_rejected', 'commission_paid',
    'new_message', 'product_approved', 'product_rejected', 'review_posted',
    'system', 'custom',
  ]),
  body('link').optional().isString(),
];
