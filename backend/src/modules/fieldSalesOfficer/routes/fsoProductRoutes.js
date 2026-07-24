const express = require('express');
const router = express.Router();
const fsoController = require('../controllers/fsoController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');

router.use(protect);
router.use(authorize('field_sales_officer'));

// Profile
router.get('/profile', fsoController.getProfile);
router.put('/profile', fsoController.updateProfile);
router.put('/location', fsoController.updateLocation);

// Product Catalog
router.get('/products/search', fsoController.searchProducts);
router.get('/products', fsoController.getProducts);
router.get('/products/:id', fsoController.getProduct);

// Cart
router.get('/cart', fsoController.getCart);
router.post('/cart', fsoController.addToCart);
router.put('/cart/:itemId', fsoController.updateCartItem);
router.delete('/cart/:itemId', fsoController.removeFromCart);
router.delete('/cart', fsoController.clearCart);

// Wishlist
router.get('/wishlist', fsoController.getWishlist);
router.post('/wishlist', fsoController.addToWishlist);
router.delete('/wishlist/:productId', fsoController.removeFromWishlist);

module.exports = router;
