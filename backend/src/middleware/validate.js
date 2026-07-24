const { validationResult } = require('express-validator');

// Middleware to handle validation errors
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg,
      value: error.value,
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
  }
  
  next();
};

// Custom validators
exports.customValidators = {
  // Validate MySQL integer ID
  isObjectId: (value) => {
    if (!/^\d+$/.test(String(value))) {
      throw new Error('Invalid ID format');
    }
    return true;
  },

  // Validate phone number (Indian format)
  isIndianPhone: (value) => {
    const phonePattern = /^[6-9]\d{9}$/;
    if (!phonePattern.test(value)) {
      throw new Error('Invalid Indian phone number format');
    }
    return true;
  },

  // Validate GST number (Indian format)
  isGSTNumber: (value) => {
    if (!value) return true; // Optional field
    const gstPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    if (!gstPattern.test(value)) {
      throw new Error('Invalid GST number format');
    }
    return true;
  },

  // Validate PAN number (Indian format)
  isPANNumber: (value) => {
    if (!value) return true; // Optional field
    const panPattern = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panPattern.test(value)) {
      throw new Error('Invalid PAN number format');
    }
    return true;
  },

  // Validate PIN code (Indian format)
  isPinCode: (value) => {
    if (!value) return true; // Optional field
    const pinPattern = /^[1-9][0-9]{5}$/;
    if (!pinPattern.test(value)) {
      throw new Error('Invalid PIN code format');
    }
    return true;
  },

  // Validate positive number
  isPositiveNumber: (value) => {
    if (value !== undefined && value !== null && value !== '') {
      const num = parseFloat(value);
      if (isNaN(num) || num < 0) {
        throw new Error('Must be a positive number');
      }
    }
    return true;
  },

  // Validate percentage (0-100)
  isPercentage: (value) => {
    if (value !== undefined && value !== null && value !== '') {
      const num = parseFloat(value);
      if (isNaN(num) || num < 0 || num > 100) {
        throw new Error('Must be a percentage between 0 and 100');
      }
    }
    return true;
  },

  // Validate date is not in past
  isFutureDate: (value) => {
    if (value) {
      const date = new Date(value);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      if (date < now) {
        throw new Error('Date cannot be in the past');
      }
    }
    return true;
  },

  // Validate date is not in future
  isPastDate: (value) => {
    if (value) {
      const date = new Date(value);
      const now = new Date();
      if (date > now) {
        throw new Error('Date cannot be in the future');
      }
    }
    return true;
  },

  // Validate email format
  isValidEmail: (value) => {
    if (!value) return true; // Optional field
    const emailPattern = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailPattern.test(value)) {
      throw new Error('Invalid email format');
    }
    return true;
  },

  // Validate URL format
  isValidUrl: (value) => {
    if (!value) return true; // Optional field
    try {
      new URL(value);
      return true;
    } catch {
      throw new Error('Invalid URL format');
    }
  },

  // Validate array length
  isArrayLength: (min, max) => (value) => {
    if (!Array.isArray(value)) {
      throw new Error('Must be an array');
    }
    if (value.length < min || (max && value.length > max)) {
      throw new Error(`Array must have between ${min} and ${max || 'unlimited'} items`);
    }
    return true;
  },

  // Validate object has required fields
  hasRequiredFields: (fields) => (value) => {
    if (!value || typeof value !== 'object') {
      throw new Error('Must be an object');
    }
    for (const field of fields) {
      if (!value[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    return true;
  },
};

// Sanitization helpers
exports.sanitize = {
  // Trim and escape string
  cleanString: (value) => {
    if (typeof value === 'string') {
      return value.trim().replace(/[<>]/g, '');
    }
    return value;
  },

  // Convert to lowercase
  toLowerCase: (value) => {
    if (typeof value === 'string') {
      return value.toLowerCase().trim();
    }
    return value;
  },

  // Convert to uppercase
  toUpperCase: (value) => {
    if (typeof value === 'string') {
      return value.toUpperCase().trim();
    }
    return value;
  },

  // Parse number
  toNumber: (value) => {
    if (value === '' || value === null || value === undefined) return value;
    const num = parseFloat(value);
    return isNaN(num) ? value : num;
  },

  // Parse integer
  toInt: (value) => {
    if (value === '' || value === null || value === undefined) return value;
    const num = parseInt(value, 10);
    return isNaN(num) ? value : num;
  },

  // Parse boolean
  toBoolean: (value) => {
    if (value === 'true' || value === '1' || value === 1 || value === true) return true;
    if (value === 'false' || value === '0' || value === 0 || value === false) return false;
    return value;
  },

  // Trim array strings
  trimArray: (value) => {
    if (Array.isArray(value)) {
      return value.map(item => typeof item === 'string' ? item.trim() : item);
    }
    return value;
  },
};

// Common validation chains
exports.commonValidations = {
  // Pagination
  pagination: [
    require('express-validator').query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer')
      .toInt(),
    require('express-validator').query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
      .toInt(),
    require('express-validator').query('sort')
      .optional()
      .isString()
      .withMessage('Sort must be a string'),
    require('express-validator').query('order')
      .optional()
      .isIn(['asc', 'desc'])
      .withMessage('Order must be asc or desc'),
  ],

  // Search
  search: [
    require('express-validator').query('q')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Search query must be between 1 and 100 characters'),
  ],

  // Date range
  dateRange: [
    require('express-validator').query('startDate')
      .optional()
      .isISO8601()
      .withMessage('Start date must be a valid ISO date'),
    require('express-validator').query('endDate')
      .optional()
      .isISO8601()
      .withMessage('End date must be a valid ISO date'),
  ],

  // ID parameter
  idParam: [
    require('express-validator').param('id')
      .isInt({ min: 1 })
      .withMessage('Invalid ID format'),
  ],
};