const { body } = require('express-validator');

exports.returnPolicyValidation = [
  body('productId').isInt({ min: 1, max: 2147483647 }).toInt().withMessage('Product ID is required and must be a valid integer'),
  body('isReturnAvailable').optional().isBoolean(),
  body('returnWindowDays').optional().isInt({ min: 0, max: 90 }),
  body('replacementAvailable').optional().isBoolean(),
  body('exchangeAvailable').optional().isBoolean(),
  body('pickupAvailable').optional().isBoolean(),
  body('refundable').optional().isBoolean(),
  body('returnConditions').optional().isArray(),
];
