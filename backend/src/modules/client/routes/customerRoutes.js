const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { customerValidation, addressValidation, noteValidation, assignFsoValidation, updateContactValidation } = require('../validators/customerValidator');

router.use(protect);

router.get('/', authorize('client', 'admin'), customerController.getCustomers);
router.get('/stats', authorize('client', 'admin'), customerController.getCustomerStats);
router.get('/:id', authorize('client', 'admin'), customerController.getCustomer);
router.get('/:id/orders', authorize('client', 'admin'), customerController.getCustomerOrders);

router.post('/', authorize('client', 'admin'), customerValidation, validate, customerController.createCustomer);
router.put('/:id', authorize('client', 'admin'), customerValidation, validate, customerController.updateCustomer);
router.delete('/:id', authorize('client', 'admin'), customerController.deleteCustomer);

router.put('/:id/assign-fso', authorize('client', 'admin'), assignFsoValidation, validate, customerController.assignFso);
router.put('/:id/contact', authorize('client', 'admin'), updateContactValidation, validate, customerController.updateContact);

router.post('/:id/addresses', authorize('client', 'admin'), addressValidation, validate, customerController.addAddress);
router.put('/:id/addresses/:addressId', authorize('client', 'admin'), addressValidation, validate, customerController.updateAddress);
router.delete('/:id/addresses/:addressId', authorize('client', 'admin'), customerController.deleteAddress);

router.post('/:id/notes', authorize('client', 'admin'), noteValidation, validate, customerController.addNote);

module.exports = router;
