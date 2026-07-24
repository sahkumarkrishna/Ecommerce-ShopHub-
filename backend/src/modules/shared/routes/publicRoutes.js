const express = require('express');
const router = express.Router();
const { getPublicProducts, getPublicProduct, getPublicCategories, searchProducts } = require('../controllers/publicController');

router.get('/products/search', searchProducts);
router.get('/products', getPublicProducts);
router.get('/products/:id', getPublicProduct);
router.get('/categories', getPublicCategories);

module.exports = router;
