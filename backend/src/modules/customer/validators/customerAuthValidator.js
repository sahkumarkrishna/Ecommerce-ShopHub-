const { body } = require('express-validator');

exports.customerRegisterValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone')
    .notEmpty().withMessage('Mobile number is required')
    .customSanitizer(value => value.replace(/\s/g, ''))
    .matches(/^\+?[1-9]\d{9,14}$/).withMessage('Enter a valid mobile number'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

exports.customerLoginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  body('rememberMe').optional().isBoolean().withMessage('Remember me must be a boolean'),
];
