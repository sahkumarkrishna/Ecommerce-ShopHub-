const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { createRazorpayOrderValidation, verifyRazorpayValidation, createStripeIntentValidation, manualPaymentValidation, refundValidation } = require('../validators/paymentValidator');

router.use(protect);

router.get('/my', paymentController.getMyPayments);
router.get('/order/:orderId', paymentController.getOrderPayments);

router.post('/razorpay/create-order', createRazorpayOrderValidation, validate, paymentController.createRazorpayOrder);
router.post('/razorpay/verify', verifyRazorpayValidation, validate, paymentController.verifyRazorpayPayment);
router.post('/stripe/create-intent', createStripeIntentValidation, validate, paymentController.createStripeIntent);
router.post('/manual', manualPaymentValidation, validate, paymentController.recordManualPayment);
router.put('/:id/refund', authorize('super_admin', 'admin'), refundValidation, validate, paymentController.refundPayment);

module.exports = router;
