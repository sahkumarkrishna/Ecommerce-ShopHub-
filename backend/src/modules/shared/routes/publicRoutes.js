const express = require('express');
const router = express.Router();
const { getPublicProducts, getPublicProduct, getPublicCategories, searchProducts, checkPincodeDelivery } = require('../controllers/publicController');

router.get('/products/search', searchProducts);
router.get('/products', getPublicProducts);
router.get('/products/:id', getPublicProduct);
router.get('/categories', getPublicCategories);
router.get('/check-delivery/:pincode', checkPincodeDelivery);

module.exports = router;
