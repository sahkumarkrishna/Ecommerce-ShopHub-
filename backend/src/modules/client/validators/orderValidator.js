const { body } = require('express-validator');

exports.orderValidation = [
  body('customer').isInt({ min: 1 }).withMessage('Valid customer ID required'),
  body('items').isArray({ min: 1 }).withMessage('At least one item required'),
  body('items.*.product').isInt({ min: 1 }).withMessage('Valid product ID required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('items.*.price').optional().isFloat({ min: 0 }).withMessage('Price must be positive'),
  body('shippingAddress').isObject().withMessage('Shipping address required'),
  body('shippingAddress.street').notEmpty().withMessage('Street is required'),
  body('shippingAddress.city').notEmpty().withMessage('City is required'),
  body('shippingAddress.state').notEmpty().withMessage('State is required'),
  body('shippingAddress.postalCode').notEmpty().withMessage('Postal code is required'),
  body('shippingAddress.country').notEmpty().withMessage('Country is required'),
  body('discount').optional().isFloat({ min: 0 }).withMessage('Discount must be positive'),
  body('discountType').optional().isIn(['fixed', 'percentage']).withMessage('Invalid discount type'),
  body('shippingCost').optional().isFloat({ min: 0 }).withMessage('Shipping cost must be positive'),
  body('paymentMethod').optional().isIn(['cash', 'card', 'upi', 'bank_transfer', 'cheque', 'credit', 'cod', 'other']).withMessage('Invalid payment method'),
  body('fieldSalesOfficer').optional().isInt({ min: 1 }).withMessage('Invalid FSO ID'),
  body('source').optional().isIn(['web', 'mobile', 'pos', 'phone', 'email', 'walk_in', 'other']).withMessage('Invalid source'),
  body('expectedDeliveryDate').optional().isISO8601().withMessage('Invalid date format'),
];

exports.statusUpdateValidation = [
  body('status').isIn([
    'draft', 'pending', 'confirmed', 'processing', 'packed',
    'shipped', 'out_for_delivery', 'delivered', 'completed',
    'cancelled', 'refunded', 'returned'
  ]).withMessage('Invalid status'),
  body('notes').optional().isString(),
  body('trackingNumber').optional().isString(),
  body('trackingUrl').optional().isURL().withMessage('Invalid tracking URL'),
];

exports.cancelValidation = [
  body('reason').optional().isString(),
];

exports.orderUpdateValidation = [
  body('notes').optional().isString(),
  body('internalNotes').optional().isString(),
  body('discount').optional().isFloat({ min: 0 }).withMessage('Discount must be positive'),
  body('discountType').optional().isIn(['fixed', 'percentage']).withMessage('Invalid discount type'),
  body('shippingCost').optional().isFloat({ min: 0 }).withMessage('Shipping cost must be positive'),
  body('shippingAddress').optional().isObject(),
  body('expectedDeliveryDate').optional().isISO8601().withMessage('Invalid date format'),
];
