const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { updateUserValidation, updateProductStatusValidation, createUserValidation, commissionActionValidation, sendNotificationValidation } = require('../validators/adminValidator');

router.use(protect);
router.use(authorize('super_admin', 'admin'));

// Dashboard & Reports
router.get('/dashboard', adminController.getDashboard);
router.get('/reports', adminController.getReports);

// User Management
router.get('/users', adminController.getUsers);
router.post('/users', createUserValidation, validate, adminController.createUser);
router.get('/users/:id', adminController.getUser);
router.put('/users/:id', updateUserValidation, validate, adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

// Product Management
router.get('/products', adminController.getProducts);
router.put('/products/:id/status', updateProductStatusValidation, validate, adminController.updateProductStatus);
router.put('/products/:id/approve', adminController.approveProduct);
router.put('/products/:id/reject', [body('reason').optional().isString()], validate, adminController.rejectProduct);
router.put('/products/:id/pending', adminController.pendingProduct);
router.post('/products/update-counts', require('../../../middleware/auth').authorize('super_admin'), require('../../shared/controllers/categoryController').updateProductCount);

// Order Management
router.get('/orders', adminController.getOrders);
router.get('/orders/stats', adminController.getOrderStats);
router.post('/orders', adminController.createOrder);
router.put('/orders/:id/status', require('../../client/controllers/orderController').updateOrderStatus);
router.put('/orders/:id/payment-status', adminController.updateOrderPaymentStatus);
router.put('/orders/:id/cancel', adminController.cancelOrder);

// Payment Management
router.get('/payments', adminController.getPayments);
router.put('/payments/:id/refund', adminController.refundPayment);

// Commission Management
router.get('/commissions/stats', adminController.getCommissionStats);
router.get('/commissions', adminController.getCommissions);
router.get('/commissions/:id', adminController.getCommission);
router.put('/commissions/:id/approve', commissionActionValidation, validate, adminController.approveCommission);
router.put('/commissions/:id/reject', commissionActionValidation, validate, adminController.rejectCommission);
router.put('/commissions/:id/pay', commissionActionValidation, validate, adminController.payCommission);

// Customer Management
router.get('/customers', adminController.getCustomers);
router.get('/customers/:id', adminController.getCustomer);
router.delete('/customers/:id', adminController.deleteCustomer);

// Seller Management
const sellerController = require('../../client/controllers/sellerController');
router.get('/sellers', sellerController.getSellers);
router.get('/sellers/stats', sellerController.getSellerStats);
router.get('/sellers/:id', sellerController.getSeller);
router.put('/sellers/:id/approve-profile', sellerController.approveSellerProfile);
router.put('/sellers/:id/reject-profile', sellerController.rejectSellerProfile);
router.put('/sellers/:id/pending-profile', sellerController.pendingSellerProfile);
router.put('/sellers/:id/verify', sellerController.verifySeller);
router.put('/sellers/:id', sellerController.updateSeller);
router.delete('/sellers/:id', sellerController.deleteSeller);

// Notification Management
router.get('/notifications', adminController.getNotifications);
router.post('/notifications', sendNotificationValidation, validate, adminController.sendNotification);

// Platform Settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

module.exports = router;
