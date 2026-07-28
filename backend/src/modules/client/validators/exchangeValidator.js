const { body } = require('express-validator');

exports.exchangeValidation = [
  body('returnRequestId').isInt().withMessage('Return request ID is required'),
  body('oldProductId').isInt().withMessage('Old product ID is required'),
  body('newProductId').isInt().withMessage('New product ID is required'),
  body('exchangeReason').optional().trim(),
  body('additionalAmount').optional().isFloat({ min: 0 }),
];
