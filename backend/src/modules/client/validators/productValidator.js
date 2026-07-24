const { body } = require('express-validator');

exports.productValidation = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('sku').trim().notEmpty().withMessage('SKU is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('description').optional().isString(),
  body('brand').optional().isString(),
  body('subCategory').optional().isString(),
  body('compareAtPrice').optional().isFloat({ min: 0 }).withMessage('Compare at price must be positive'),
  body('costPrice').optional().isFloat({ min: 0 }).withMessage('Cost price must be positive'),
  body('lowStockThreshold').optional().isInt({ min: 0 }).withMessage('Low stock threshold must be a positive integer'),
  body('trackInventory').optional().isBoolean().withMessage('Track inventory must be boolean'),
  body('status').optional().isIn(['draft', 'active', 'inactive', 'archived']).withMessage('Invalid status'),
  body('isFeatured').optional().isBoolean(),
  body('taxRate').optional().isFloat({ min: 0, max: 100 }).withMessage('Tax rate must be between 0 and 100'),
  body('taxInclusive').optional().isBoolean(),
  body('weight').optional().isFloat({ min: 0 }).withMessage('Weight must be positive'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('seoTitle').optional().isString().isLength({ max: 70 }).withMessage('SEO title max 70 chars'),
  body('seoDescription').optional().isString().isLength({ max: 160 }).withMessage('SEO description max 160 chars'),
  body('seoKeywords').optional().isArray(),

  // Images validation
  body('images').optional().isArray({ min: 1, max: 4 }).withMessage('Product must have 1-4 images'),
  body('images.*.url').optional().isString().notEmpty().withMessage('Image URL is required'),
  body('images.*.alt').optional().isString(),
  body('images.*.isPrimary').optional().isBoolean(),

  // Color variants validation
  body('colorVariants').optional().isArray().withMessage('Color variants must be an array'),
  body('colorVariants.*.name').optional().trim().notEmpty().withMessage('Color name is required'),
  body('colorVariants.*.hexCode').optional().isString(),
  body('colorVariants.*.images').optional().isArray({ min: 1, max: 4 }).withMessage('Each color must have 1-4 images'),
  body('colorVariants.*.images.*.url').optional().isString().notEmpty(),
  body('colorVariants.*.sizes').optional().isArray().withMessage('Sizes must be an array'),
  body('colorVariants.*.sizes.*.name').optional().trim().notEmpty().withMessage('Size name is required'),
  body('colorVariants.*.sizes.*.sku').optional().isString(),
  body('colorVariants.*.sizes.*.price').optional().isFloat({ min: 0 }),
  body('colorVariants.*.sizes.*.compareAtPrice').optional().isFloat({ min: 0 }),
  body('colorVariants.*.sizes.*.stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('colorVariants.*.sizes.*.isActive').optional().isBoolean(),

  // Available sizes & colors
  body('availableSizes').optional().isArray().withMessage('Available sizes must be an array'),
  body('availableSizes.*').optional().isString().trim().notEmpty(),
  body('availableColors').optional().isArray(),
  body('availableColors.*.name').optional().isString().trim().notEmpty(),
  body('availableColors.*.hexCode').optional().isString(),
];

exports.stockUpdateValidation = [
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a positive integer'),
  body('operation').optional().isIn(['set', 'add', 'subtract']).withMessage('Invalid operation'),
];

exports.bulkUpdateValidation = [
  body('ids').isArray({ min: 1 }).withMessage('Product IDs array is required'),
  body('updates').isObject().withMessage('Updates object is required'),
];
