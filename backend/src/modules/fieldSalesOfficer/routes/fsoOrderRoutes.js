const express = require('express');
const router = express.Router();
const orderController = require('../../client/controllers/orderController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { orderValidation, statusUpdateValidation } = require('../../client/validators/orderValidator');

router.use(protect);
router.use(authorize('field_sales_officer'));

router.get('/my-orders', orderController.getFsoOrders);
router.post('/', orderValidation, validate, orderController.createOrder);
router.get('/:id', orderController.getOrder);
router.put('/:id/status', statusUpdateValidation, validate, orderController.updateOrderStatus);

module.exports = router;
