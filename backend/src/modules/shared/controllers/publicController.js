const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Product = require('../../../models/Product');
const Category = require('../../../models/Category');
const db = require('../../../config/db');

exports.getPublicProducts = asyncHandler(async (req, res, next) => {
  const {
    page = 1, limit = 20, category, subCategory, brand,
    minPrice, maxPrice, search, sort = '-created_at',
    isFeatured, inStock,
  } = req.query;

  const conditions = ['status = ?', "(approval_status = 'approved' OR approval_status IS NULL)"];
  const params = ['active'];

  if (category) { conditions.push('category = ?'); params.push(category); }
  if (subCategory) { conditions.push('subCategory = ?'); params.push(subCategory); }
  if (brand) { conditions.push('brand = ?'); params.push(brand); }
  if (isFeatured === 'true') { conditions.push('isFeatured = ?'); params.push(true); }
  if (inStock === 'true') { conditions.push('stock > ?'); params.push(0); }
  if (minPrice) { conditions.push('price >= ?'); params.push(parseFloat(minPrice)); }
  if (maxPrice) { conditions.push('price <= ?'); params.push(parseFloat(maxPrice)); }
  if (search) {
    conditions.push('(name LIKE ? OR description LIKE ? OR tags LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const where = conditions.join(' AND ');

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  let orderBy = 'created_at DESC';
  if (sort) {
    if (sort.startsWith('-')) {
      const field = sort.substring(1);
      if (field === 'discount') {
        orderBy = `(CASE WHEN compareAtPrice > 0 THEN (compareAtPrice - price) / compareAtPrice ELSE 0 END) DESC`;
      } else {
        orderBy = `${field === 'createdAt' ? 'created_at' : field} DESC`;
      }
    } else {
      const field = sort;
      if (field === 'discount') {
        orderBy = `(CASE WHEN compareAtPrice > 0 THEN (compareAtPrice - price) / compareAtPrice ELSE 0 END) ASC`;
      } else {
        orderBy = `${field === 'createdAt' ? 'created_at' : field} ASC`;
      }
    }
  }

  const [products, total] = await Promise.all([
    Product.find(where, params, { orderBy, limit: limitNum, offset: skip }),
    Product.countDocuments(where, params),
  ]);

  res.status(200).json({
    success: true,
    count: products.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: products,
  });
});

exports.getPublicProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(parseInt(req.params.id));

  if (!product || product.status !== 'active') {
    return next(new ErrorResponse('Product not found', 404));
  }

  if (product.approval_status && product.approval_status !== 'approved') {
    return next(new ErrorResponse('Product not found', 404));
  }

  res.status(200).json({ success: true, data: product });
});

exports.getPublicCategories = asyncHandler(async (req, res, next) => {
  const categories = await Category.find({ isActive: true, parent_id: null }, [], { orderBy: 'sortOrder, name' });

  res.status(200).json({ success: true, data: categories });
});

exports.searchProducts = asyncHandler(async (req, res, next) => {
  const { q, page = 1, limit = 20 } = req.query;

  if (!q || q.trim().length < 2) {
    return next(new ErrorResponse('Search query must be at least 2 characters', 400));
  }

  const where = "status = ? AND (approval_status = 'approved' OR approval_status IS NULL) AND (name LIKE ? OR description LIKE ? OR tags LIKE ? OR brand LIKE ?)";
  const params = ['active', `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`];

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(where, params, { orderBy: 'totalSold DESC', limit: limitNum, offset: skip }),
    Product.countDocuments(where, params),
  ]);

  res.status(200).json({
    success: true,
    count: products.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: products,
  });
});

exports.checkPincodeDelivery = asyncHandler(async (req, res, next) => {
  const { pincode } = req.params;
  if (!pincode || pincode.length < 4 || pincode.length > 10) {
    return next(new ErrorResponse('Invalid pincode', 400));
  }

  const [rows] = await db.query(
    `SELECT id, name FROM users
     WHERE role = 'field_sales_officer' AND status = 'active'
       AND (JSON_SEARCH(pincodes, 'one', ?) IS NOT NULL OR JSON_SEARCH(pincodes, 'one', CONCAT(?, '%')) IS NOT NULL)`,
    [pincode, pincode]
  );

  const deliverable = rows.length > 0;
  let estimate = null;
  if (deliverable) {
    const first = parseInt(pincode.charAt(0));
    estimate = first <= 4 ? '2-4 business days' : first <= 7 ? '3-5 business days' : '5-7 business days';
  }

  res.status(200).json({
    success: true,
    deliverable,
    pincode,
    estimate,
    codAvailable: deliverable,
    message: deliverable ? `Delivery available to ${pincode}` : `Sorry, we don't deliver to ${pincode} yet`,
  });
});
