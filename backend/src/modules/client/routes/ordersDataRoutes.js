const express = require('express');
const router = express.Router();
const ordersDataController = require('../controllers/ordersDataController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { ordersDataValidation, ordersDataUpdateValidation } = require('../validators/ordersDataValidator');

router.use(protect);

router.get('/stats', authorize('client', 'admin'), ordersDataController.getOrdersDataStats);
router.get('/', authorize('client', 'admin'), ordersDataController.getOrdersData);
router.get('/:id', authorize('client', 'admin'), ordersDataController.getOrdersDataById);
router.post('/', authorize('client', 'admin'), ordersDataValidation, validate, ordersDataController.createOrdersData);
router.put('/:id', authorize('client', 'admin'), ordersDataUpdateValidation, validate, ordersDataController.updateOrdersData);
router.delete('/:id', authorize('client', 'admin'), ordersDataController.deleteOrdersData);

module.exports = router;
