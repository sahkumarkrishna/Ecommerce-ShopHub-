const { body } = require('express-validator');

exports.createReviewValidation = [
  body('productId').isInt({ min: 1 }).withMessage('Valid product ID required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'),
  body('comment').trim().notEmpty().withMessage('Comment is required'),
  body('title').optional().trim().isLength({ max: 100 }),
  body('orderId').optional().isInt({ min: 1 }),
];

exports.updateReviewValidation = [
  body('rating').optional().isInt({ min: 1, max: 5 }),
  body('comment').optional().trim().notEmpty(),
  body('title').optional().trim().isLength({ max: 100 }),
];

exports.replyValidation = [
  body('comment').trim().notEmpty().withMessage('Reply comment is required'),
];
