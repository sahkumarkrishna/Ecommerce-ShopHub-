const { body } = require('express-validator');

exports.customerValidation = [
  body('name').trim().notEmpty().withMessage('Customer name is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('type').optional().isIn(['retail', 'wholesale', 'distributor', 'institutional']).withMessage('Invalid customer type'),
  body('tier').optional().isIn(['bronze', 'silver', 'gold', 'platinum']).withMessage('Invalid tier'),
  body('status').optional().isIn(['lead', 'active', 'inactive', 'blocked']).withMessage('Invalid status'),
  body('companyName').optional().isString(),
  body('gstNumber').optional().isString(),
  body('addresses').optional().isArray().withMessage('Addresses must be an array'),
  body('fieldSalesOfficer').optional().isInt({ min: 1 }).withMessage('Invalid FSO ID'),
  body('source').optional().isIn(['walk_in', 'referral', 'online', 'cold_call', 'exhibition', 'other']).withMessage('Invalid source'),
];

exports.addressValidation = [
  body('type').optional().isIn(['shipping', 'billing', 'both']).withMessage('Invalid address type'),
  body('addressLine1').notEmpty().withMessage('Address line 1 is required'),
  body('city').notEmpty().withMessage('City is required'),
  body('state').notEmpty().withMessage('State is required'),
  body('postalCode').notEmpty().withMessage('Postal code is required'),
  body('country').notEmpty().withMessage('Country is required'),
  body('isDefault').optional().isBoolean().withMessage('isDefault must be boolean'),
];

exports.noteValidation = [
  body('content').trim().notEmpty().withMessage('Note content is required'),
  body('isInternal').optional().isBoolean().withMessage('isInternal must be boolean'),
];

exports.assignFsoValidation = [
  body('fieldSalesOfficer').isInt({ min: 1 }).withMessage('Valid FSO ID required'),
];

exports.updateContactValidation = [
  body('name').optional().isString(),
  body('phone').optional().isString(),
  body('email').optional().isEmail(),
  body('alternatePhone').optional().isString(),
];
