const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { protect, authorize } = require('../../../middleware/auth');
const { validateZod } = require('../../../middleware/validateZod');
const { addressSchema, profileSchema, savedPaymentMethodSchema, changePasswordSchema, wishlistSchema, createOrderSchema, cancelOrderSchema } = require('../../../validations/customerSchemas');

router.use(protect);
router.use(authorize('customer'));

// Profile
router.get('/profile', customerController.getProfile);
router.put('/profile', validateZod(profileSchema), customerController.updateProfile);
router.put('/change-password', validateZod(changePasswordSchema), customerController.changePassword);

// Saved Payment Methods
router.post('/payment-methods', validateZod(savedPaymentMethodSchema), customerController.addSavedPaymentMethod);
router.delete('/payment-methods/:methodId', customerController.deleteSavedPaymentMethod);
router.put('/payment-methods/:methodId/default', customerController.setDefaultPaymentMethod);

// Default Shipping Address
router.put('/default-shipping-address/:addressId', customerController.setDefaultShippingAddress);

// Dashboard
router.get('/dashboard-stats', customerController.getDashboardStats);
router.get('/activity', customerController.getActivity);

// Orders
router.get('/orders', customerController.getMyOrders);
router.get('/orders/:id', customerController.getOrder);
router.post('/orders', validateZod(createOrderSchema), customerController.createOrder);
router.put('/orders/:id/cancel', validateZod(cancelOrderSchema), customerController.cancelOrder);

// Wishlist
router.get('/wishlist', customerController.getWishlist);
router.post('/wishlist', validateZod(wishlistSchema), customerController.addToWishlist);
router.delete('/wishlist/:productId', customerController.removeFromWishlist);

// Addresses
router.get('/addresses', customerController.getAddresses);
router.post('/addresses', validateZod(addressSchema), customerController.addAddress);
router.put('/addresses/:addressId', validateZod(addressSchema), customerController.updateAddress);
router.delete('/addresses/:addressId', customerController.deleteAddress);

// Returns
router.get('/returns', customerController.getMyReturns);
router.put('/returns/:id/cancel', customerController.cancelReturn);

// Report
router.get('/report', customerController.getCustomerReport);

// Notifications
router.get('/notifications', customerController.getNotifications);
router.put('/notifications/read-all', customerController.markNotificationRead);
router.put('/notifications/:id/read', customerController.markNotificationRead);

module.exports = router;
