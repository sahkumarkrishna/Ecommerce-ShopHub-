const { body } = require('express-validator');

exports.addToCartValidation = [
  body('productId').isInt({ min: 1 }).withMessage('Valid product ID required'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
];

exports.updateCartItemValidation = [
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
];

exports.addToWishlistValidation = [
  body('productId').isInt({ min: 1 }).withMessage('Valid product ID required'),
];
