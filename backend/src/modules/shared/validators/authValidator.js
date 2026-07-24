const { body } = require('express-validator');

exports.registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['client', 'field_sales_officer', 'customer']).withMessage('Role must be client, field_sales_officer, or customer'),
  body('phone').notEmpty().withMessage('Mobile number is required')
    .customSanitizer(value => {
      let v = String(value).replace(/\s/g, '');
      if (v.startsWith('0')) v = v.substring(1);
      if (!v.startsWith('+')) v = '+91' + v;
      return v;
    })
    .matches(/^\+?[1-9]\d{9,14}$/).withMessage('Enter a valid mobile number'),
];

exports.loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

exports.updateDetailsValidation = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('phone').optional().matches(/^\+?[1-9]\d{9,14}$/).withMessage('Valid phone number required'),
];

exports.updatePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
];
