const { body } = require('express-validator');

exports.customerAddressValidation = [
  body('addressLine1').trim().notEmpty().withMessage('Address line 1 is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('postalCode').trim().notEmpty().withMessage('Postal code is required'),
  body('country').optional().trim(),
  body('type').optional().isIn(['billing', 'shipping', 'both']),
  body('name').optional().trim(),
  body('phone').optional().trim(),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('isDefault').optional().isBoolean(),
];

exports.customerProfileValidation = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('phone').optional().matches(/^\+?[1-9]\d{9,14}$/).withMessage('Valid phone number required'),
];

exports.wishlistValidation = [
  body('productId').isInt({ min: 1 }).withMessage('Valid product ID is required'),
];
