const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { orderValidation, statusUpdateValidation, cancelValidation, orderUpdateValidation } = require('../validators/orderValidator');

router.use(protect);

router.get('/', authorize('client', 'admin'), orderController.getOrders);
router.get('/stats', authorize('client', 'admin'), orderController.getOrderStats);
router.get('/:id', authorize('client', 'field_sales_officer', 'admin'), orderController.getOrder);

router.post('/', authorize('client', 'admin'), orderValidation, validate, orderController.createOrder);
router.put('/:id', authorize('client', 'admin'), orderUpdateValidation, validate, orderController.updateOrder);
router.put('/:id/status', authorize('client', 'admin'), statusUpdateValidation, validate, orderController.updateOrderStatus);
router.put('/:id/cancel', authorize('client', 'admin'), cancelValidation, validate, orderController.cancelOrder);

module.exports = router;
