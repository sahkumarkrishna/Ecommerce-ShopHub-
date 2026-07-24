const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { customerAddressValidation, customerProfileValidation, wishlistValidation } = require('../validators/customerValidator');

router.use(protect);
router.use(authorize('customer'));

// Profile
router.get('/profile', customerController.getProfile);
router.put('/profile', customerProfileValidation, validate, customerController.updateProfile);

// Orders
router.get('/orders', customerController.getMyOrders);
router.get('/orders/:id', customerController.getOrder);
router.post('/orders', customerController.createOrder);
router.put('/orders/:id/cancel', customerController.cancelOrder);

// Wishlist
router.get('/wishlist', customerController.getWishlist);
router.post('/wishlist', wishlistValidation, validate, customerController.addToWishlist);
router.delete('/wishlist/:productId', customerController.removeFromWishlist);

// Addresses
router.get('/addresses', customerController.getAddresses);
router.post('/addresses', customerAddressValidation, validate, customerController.addAddress);
router.put('/addresses/:addressId', customerAddressValidation, validate, customerController.updateAddress);
router.delete('/addresses/:addressId', customerController.deleteAddress);

// Notifications
router.get('/notifications', customerController.getNotifications);
router.put('/notifications/:id/read', customerController.markNotificationRead);

module.exports = router;
