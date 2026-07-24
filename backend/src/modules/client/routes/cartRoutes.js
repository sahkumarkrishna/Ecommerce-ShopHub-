const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { protect } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { addToCartValidation, updateCartItemValidation, addToWishlistValidation } = require('../validators/cartValidator');

router.use(protect);

router.get('/', cartController.getCart);
router.post('/items', addToCartValidation, validate, cartController.addToCart);
router.put('/items/:itemId', updateCartItemValidation, validate, cartController.updateCartItem);
router.delete('/items/:itemId', cartController.removeFromCart);
router.delete('/', cartController.clearCart);

router.get('/wishlist', cartController.getWishlist);
router.post('/wishlist', addToWishlistValidation, validate, cartController.addToWishlist);
router.delete('/wishlist/:productId', cartController.removeFromWishlist);

module.exports = router;
