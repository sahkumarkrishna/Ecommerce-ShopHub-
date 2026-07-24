const express = require('express');
const router = express.Router();
const customerController = require('../../client/controllers/customerController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { customerValidation, addressValidation, noteValidation, updateContactValidation } = require('../../client/validators/customerValidator');

router.use(protect);
router.use(authorize('field_sales_officer'));

router.get('/my-customers', customerController.getFsoCustomers);
router.post('/', customerValidation, validate, customerController.createCustomer);
router.get('/:id', customerController.getCustomer);
router.get('/:id/orders', customerController.getCustomerOrders);

router.put('/:id/contact', updateContactValidation, validate, customerController.updateContact);

router.post('/:id/addresses', addressValidation, validate, customerController.addAddress);
router.put('/:id/addresses/:addressId', addressValidation, validate, customerController.updateAddress);
router.delete('/:id/addresses/:addressId', customerController.deleteAddress);

router.post('/:id/notes', noteValidation, validate, customerController.addNote);

module.exports = router;
