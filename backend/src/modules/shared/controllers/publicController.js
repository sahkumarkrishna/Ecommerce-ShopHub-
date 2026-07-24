const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Product = require('../../../models/Product');
const Category = require('../../../models/Category');

exports.getPublicProducts = asyncHandler(async (req, res, next) => {
  const {
    page = 1, limit = 20, category, subCategory, brand,
    minPrice, maxPrice, search, sort = '-created_at',
    isFeatured, inStock,
  } = req.query;

  const conditions = ['status = ?'];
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
      orderBy = `${field === 'createdAt' ? 'created_at' : field} DESC`;
    } else {
      const field = sort;
      orderBy = `${field === 'createdAt' ? 'created_at' : field} ASC`;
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
  const product = await Product.findOne({ id: parseInt(req.params.id), status: 'active' });

  if (!product) {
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

  const where = "status = ? AND (name LIKE ? OR description LIKE ? OR tags LIKE ? OR brand LIKE ?)";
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
