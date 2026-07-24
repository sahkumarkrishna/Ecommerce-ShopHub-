const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const User = require('../../../models/User');
const Product = require('../../../models/Product');
const Cart = require('../../../models/Cart');

// ============================================================
// HELPERS
// ============================================================

async function enrichWithOwners(products) {
  if (!products.length) return products;
  const ownerIds = [...new Set(products.map(p => p.owner_id).filter(Boolean))];
  if (!ownerIds.length) return products;
  const owners = await User.find({ id: { $in: ownerIds } }, { select: 'id, name, company' });
  const ownerMap = {};
  owners.forEach(u => { ownerMap[u.id] = u; });
  return products.map(p => ({ ...p, owner: ownerMap[p.owner_id] || null }));
}

async function getEnrichedCartItems(cartId) {
  const items = await Cart.getItems(cartId);
  if (!items.length) return [];
  const productIds = [...new Set(items.map(i => i.product_id))];
  const products = productIds.length ? await Product.find({ id: { $in: productIds } }) : [];
  const productMap = {};
  products.forEach(p => { productMap[p.id] = p; });
  return items.map(item => ({ ...item, product: productMap[item.product_id] || null }));
}

async function getEnrichedWishlistItems(cartId) {
  const items = await Cart.getWishlist(cartId);
  if (!items.length) return [];
  const productIds = [...new Set(items.map(i => i.product_id))];
  const products = productIds.length ? await Product.find({ id: { $in: productIds } }) : [];
  const productMap = {};
  products.forEach(p => { productMap[p.id] = p; });
  return items.map(item => ({ ...item, product: productMap[item.product_id] || null }));
}

// ============================================================
// FSO PROFILE
// ============================================================

// @desc    Get FSO profile
// @route   GET /api/v1/fso/profile
// @access  Private (field_sales_officer)
exports.getProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ErrorResponse('User not found', 404));
  delete user.password;
  res.status(200).json({ success: true, data: user });
});

// @desc    Update FSO profile
// @route   PUT /api/v1/fso/profile
// @access  Private (field_sales_officer)
exports.updateProfile = asyncHandler(async (req, res, next) => {
  const allowedFields = ['name', 'phone', 'avatar', 'address'];
  const updates = {};
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  if (!Object.keys(updates).length) {
    return next(new ErrorResponse('No valid fields to update', 400));
  }

  const user = await User.update(req.user.id, updates);
  if (!user) return next(new ErrorResponse('User not found', 404));
  delete user.password;
  res.status(200).json({ success: true, data: user });
});

// @desc    Update FSO location
// @route   PUT /api/v1/fso/location
// @access  Private (field_sales_officer)
exports.updateLocation = asyncHandler(async (req, res, next) => {
  const { longitude, latitude } = req.body;
  if (longitude === undefined || latitude === undefined) {
    return next(new ErrorResponse('Longitude and latitude are required', 400));
  }
  await User.update(req.user.id, {
    location: { type: 'Point', coordinates: [longitude, latitude] },
    lastLocationUpdate: new Date(),
  });
  res.status(200).json({ success: true, message: 'Location updated' });
});

// ============================================================
// FSO PRODUCT CATALOG
// ============================================================

// @desc    Browse all active products (FSO catalog)
// @route   GET /api/v1/fso/products
// @access  Private (field_sales_officer)
exports.getProducts = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, category, minPrice, maxPrice, inStock, sort = '-createdAt' } = req.query;

  const query = { status: 'active' };
  if (search) query.name = { $regex: search };
  if (category) query.category = category;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = parseFloat(minPrice);
    if (maxPrice) query.price.$lte = parseFloat(maxPrice);
  }
  if (inStock === 'true') {
    query.$or = [
      { trackInventory: false },
      { trackInventory: true, stock: { $gt: 0 } },
    ];
  }

  const sortMap = {
    '-createdAt': 'created_at DESC',
    'createdAt': 'created_at ASC',
    '-price': 'price DESC',
    'price': 'price ASC',
    '-name': 'name DESC',
    'name': 'name ASC',
  };
  const orderBy = sortMap[sort] || 'created_at DESC';

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(query, {
      select: 'name, sku, price, compareAtPrice, images, stock, category, brand, isFeatured, description',
      orderBy,
      limit: limitNum,
      offset,
    }),
    Product.count(query),
  ]);

  const enrichedProducts = await enrichWithOwners(products);

  res.status(200).json({
    success: true,
    count: enrichedProducts.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enrichedProducts,
  });
});

// @desc    Get single product detail (FSO)
// @route   GET /api/v1/fso/products/:id
// @access  Private (field_sales_officer)
exports.getProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ id: req.params.id, status: 'active' });
  if (!product) return next(new ErrorResponse('Product not found', 404));

  const [enriched] = await enrichWithOwners([product]);
  res.status(200).json({ success: true, data: enriched });
});

// @desc    Search products for FSO
// @route   GET /api/v1/fso/products/search
// @access  Private (field_sales_officer)
exports.searchProducts = asyncHandler(async (req, res, next) => {
  const { q, category, minPrice, maxPrice, inStock, page = 1, limit = 20 } = req.query;
  const query = { status: 'active' };
  if (q) query.name = { $regex: q };
  if (category) query.category = category;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = parseFloat(minPrice);
    if (maxPrice) query.price.$lte = parseFloat(maxPrice);
  }
  if (inStock === 'true') {
    query.$or = [
      { trackInventory: false },
      { trackInventory: true, stock: { $gt: 0 } },
    ];
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(query, {
      select: 'name, sku, price, compareAtPrice, images, stock, category, brand, isFeatured',
      orderBy: 'isFeatured DESC, created_at DESC',
      limit: limitNum,
      offset,
    }),
    Product.count(query),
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

// ============================================================
// FSO CART (FSOs add products to cart on behalf of customers)
// ============================================================

// @desc    Get FSO's cart
// @route   GET /api/v1/fso/cart
// @access  Private (field_sales_officer)
exports.getCart = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) {
    cart = await Cart.create({ user_id: req.user.id });
  }
  const items = await getEnrichedCartItems(cart.id);
  res.status(200).json({ success: true, data: { ...cart, items } });
});

// @desc    Add item to FSO's cart
// @route   POST /api/v1/fso/cart
// @access  Private (field_sales_officer)
exports.addToCart = asyncHandler(async (req, res, next) => {
  const { productId, quantity = 1, variant } = req.body;

  const product = await Product.findOne({ id: productId, status: 'active' });
  if (!product) return next(new ErrorResponse('Product not found', 404));
  if (product.trackInventory && product.stock < quantity) {
    return next(new ErrorResponse('Insufficient stock', 400));
  }

  let cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) {
    cart = await Cart.create({ user_id: req.user.id });
  }

  await Cart.addItem(cart.id, productId, quantity, product.price, variant);

  const items = await getEnrichedCartItems(cart.id);
  res.status(200).json({ success: true, data: { ...cart, items } });
});

// @desc    Update FSO cart item quantity
// @route   PUT /api/v1/fso/cart/:itemId
// @access  Private (field_sales_officer)
exports.updateCartItem = asyncHandler(async (req, res, next) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) return next(new ErrorResponse('Quantity must be at least 1', 400));

  const cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) return next(new ErrorResponse('Cart not found', 404));

  const cartItems = await Cart.getItems(cart.id);
  const item = cartItems.find(i => String(i.id) === String(req.params.itemId));
  if (!item) return next(new ErrorResponse('Cart item not found', 404));

  const product = await Product.findById(item.product_id);
  if (product && product.trackInventory && product.stock < quantity) {
    return next(new ErrorResponse('Insufficient stock', 400));
  }

  await Cart.updateItemQuantity(req.params.itemId, quantity);

  const items = await getEnrichedCartItems(cart.id);
  res.status(200).json({ success: true, data: { ...cart, items } });
});

// @desc    Remove item from FSO's cart
// @route   DELETE /api/v1/fso/cart/:itemId
// @access  Private (field_sales_officer)
exports.removeFromCart = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) return next(new ErrorResponse('Cart not found', 404));

  const cartItems = await Cart.getItems(cart.id);
  const item = cartItems.find(i => String(i.id) === String(req.params.itemId));
  if (!item) return next(new ErrorResponse('Cart item not found', 404));

  await Cart.removeItem(req.params.itemId);

  const items = await getEnrichedCartItems(cart.id);
  res.status(200).json({ success: true, data: { ...cart, items } });
});

// @desc    Clear FSO's cart
// @route   DELETE /api/v1/fso/cart
// @access  Private (field_sales_officer)
exports.clearCart = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) return next(new ErrorResponse('Cart not found', 404));

  await Cart.pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cart.id]);
  res.status(200).json({ success: true, message: 'Cart cleared' });
});

// ============================================================
// FSO WISHLIST
// ============================================================

// @desc    Get FSO's wishlist
// @route   GET /api/v1/fso/wishlist
// @access  Private (field_sales_officer)
exports.getWishlist = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) {
    cart = await Cart.create({ user_id: req.user.id });
  }
  const items = await getEnrichedWishlistItems(cart.id);
  res.status(200).json({ success: true, data: items });
});

// @desc    Add product to FSO's wishlist
// @route   POST /api/v1/fso/wishlist
// @access  Private (field_sales_officer)
exports.addToWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.body;

  const product = await Product.findOne({ id: productId, status: 'active' });
  if (!product) return next(new ErrorResponse('Product not found', 404));

  let cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) {
    cart = await Cart.create({ user_id: req.user.id });
  }

  const [existing] = await Cart.pool.query(
    'SELECT id FROM wishlist_items WHERE cart_id = ? AND product_id = ?',
    [cart.id, productId]
  );
  if (existing.length) return next(new ErrorResponse('Product already in wishlist', 400));

  await Cart.addToWishlist(cart.id, productId);

  const items = await getEnrichedWishlistItems(cart.id);
  res.status(200).json({ success: true, data: items });
});

// @desc    Remove product from FSO's wishlist
// @route   DELETE /api/v1/fso/wishlist/:productId
// @access  Private (field_sales_officer)
exports.removeFromWishlist = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne('user_id = ?', [req.user.id]);
  if (!cart) return next(new ErrorResponse('Cart not found', 404));

  await Cart.removeFromWishlist(cart.id, req.params.productId);

  const items = await getEnrichedWishlistItems(cart.id);
  res.status(200).json({ success: true, data: items });
});
