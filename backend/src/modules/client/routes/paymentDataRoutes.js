const express = require('express');
const router = express.Router();
const paymentDataController = require('../controllers/paymentDataController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { paymentDataValidation, paymentDataUpdateValidation } = require('../validators/paymentDataValidator');

router.use(protect);

router.get('/stats', authorize('client', 'admin'), paymentDataController.getPaymentDataStats);
router.get('/', authorize('client', 'admin'), paymentDataController.getPaymentData);
router.get('/:id', authorize('client', 'admin'), paymentDataController.getPaymentDataById);
router.post('/', authorize('client', 'admin'), paymentDataValidation, validate, paymentDataController.createPaymentData);
router.put('/:id', authorize('client', 'admin'), paymentDataUpdateValidation, validate, paymentDataController.updatePaymentData);
router.delete('/:id', authorize('client', 'admin'), paymentDataController.deletePaymentData);

module.exports = router;
