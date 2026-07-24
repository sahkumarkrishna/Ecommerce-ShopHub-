const express = require('express');
const router = express.Router();
const customerAuthController = require('../controllers/customerAuthController');
const { validate } = require('../../../middleware/validate');
const {
  customerRegisterValidation,
  customerLoginValidation,
} = require('../validators/customerAuthValidator');

// Public routes
router.post('/register', customerRegisterValidation, validate, customerAuthController.customerRegister);
router.post('/login', customerLoginValidation, validate, customerAuthController.customerLogin);

module.exports = router;
