const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Cart = require('../../../models/Cart');
const Product = require('../../../models/Product');

async function getCartWithProducts(cart) {
  if (!cart) return null;
  const items = await Cart.getItems(cart.id);
  const enrichedItems = await Promise.all(items.map(async (item) => {
    const product = await Product.findById(item.product_id);
    return {
      ...item,
      product: product ? { id: product.id, name: product.name, sku: product.sku, price: product.price, images: product.images, stock: product.stock, trackInventory: product.trackInventory } : null,
    };
  }));
  return { ...cart, items: enrichedItems };
}

async function getWishlistWithProducts(cart) {
  if (!cart) return null;
  const wishlistItems = await Cart.getWishlist(cart.id);
  const enrichedItems = await Promise.all(wishlistItems.map(async (w) => {
    const product = await Product.findById(w.product_id);
    return {
      ...w,
      product: product ? { id: product.id, name: product.name, sku: product.sku, price: product.price, images: product.images, stock: product.stock, status: product.status } : null,
    };
  }));
  return enrichedItems;
}

exports.getCart = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findByUser(req.user.id);
  const enrichedCart = await getCartWithProducts(cart);
  res.status(200).json({ success: true, data: enrichedCart });
});

exports.addToCart = asyncHandler(async (req, res, next) => {
  const { productId, quantity = 1, variant } = req.body;
  const product = await Product.findById(productId);
  if (!product) return next(new ErrorResponse('Product not found', 404));
  if (product.status !== 'active') return next(new ErrorResponse('Product is not available', 400));
  if (product.trackInventory && product.stock < quantity) return next(new ErrorResponse('Insufficient stock', 400));

  let cart = await Cart.findByUser(req.user.id);
  if (!cart) cart = await Cart.create({ user_id: req.user.id });

  const items = await Cart.getItems(cart.id);
  const existingItem = items.find(item => item.product_id == productId && JSON.stringify({ name: item.variant_name, value: item.variant_value }) === JSON.stringify(variant || {}));

  if (existingItem) {
    const newQty = existingItem.quantity + quantity;
    if (product.trackInventory && product.stock < newQty) return next(new ErrorResponse('Insufficient stock', 400));
    await Cart.updateItemQuantity(existingItem.id, newQty);
  } else {
    await Cart.addItem(cart.id, productId, quantity, product.price, variant || null);
  }

  const updatedCart = await Cart.findByUser(req.user.id);
  const enrichedCart = await getCartWithProducts(updatedCart);
  res.status(200).json({ success: true, data: enrichedCart });
});

exports.updateCartItem = asyncHandler(async (req, res, next) => {
  const { quantity } = req.body;
  if (quantity < 1) return next(new ErrorResponse('Quantity must be at least 1', 400));

  let cart = await Cart.findByUser(req.user.id);
  if (!cart) return next(new ErrorResponse('Cart not found', 404));

  const items = await Cart.getItems(cart.id);
  const item = items.find(i => i.id == req.params.itemId);
  if (!item) return next(new ErrorResponse('Cart item not found', 404));

  const product = await Product.findById(item.product_id);
  if (product && product.trackInventory && product.stock < quantity) return next(new ErrorResponse('Insufficient stock', 400));

  await Cart.updateItemQuantity(item.id, quantity);
  const updatedCart = await Cart.findByUser(req.user.id);
  const enrichedCart = await getCartWithProducts(updatedCart);
  res.status(200).json({ success: true, data: enrichedCart });
});

exports.removeFromCart = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findByUser(req.user.id);
  if (!cart) return next(new ErrorResponse('Cart not found', 404));

  const items = await Cart.getItems(cart.id);
  const item = items.find(i => i.id == req.params.itemId);
  if (!item) return next(new ErrorResponse('Cart item not found', 404));

  await Cart.removeItem(item.id);
  const updatedCart = await Cart.findByUser(req.user.id);
  const enrichedCart = await getCartWithProducts(updatedCart);
  res.status(200).json({ success: true, data: enrichedCart });
});

exports.clearCart = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findByUser(req.user.id);
  if (cart) { await Cart.clearCart(cart.id); }
  res.status(200).json({ success: true, message: 'Cart cleared', data: cart });
});

exports.getWishlist = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findByUser(req.user.id);
  const wishlist = await getWishlistWithProducts(cart);
  res.status(200).json({ success: true, data: wishlist });
});

exports.addToWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) return next(new ErrorResponse('Product not found', 404));

  let cart = await Cart.findByUser(req.user.id);
  if (!cart) cart = await Cart.create({ user_id: req.user.id });

  const existingWishlist = await Cart.getWishlist(cart.id);
  const exists = existingWishlist.some(w => w.product_id == productId);
  if (exists) return next(new ErrorResponse('Product already in wishlist', 400));

  await Cart.addToWishlist(cart.id, productId);
  const wishlist = await getWishlistWithProducts(cart);
  res.status(200).json({ success: true, data: wishlist });
});

exports.removeFromWishlist = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findByUser(req.user.id);
  if (!cart) return next(new ErrorResponse('Cart not found', 404));

  await Cart.removeFromWishlist(cart.id, req.params.productId);
  const wishlist = await getWishlistWithProducts(cart);
  res.status(200).json({ success: true, data: wishlist });
});
