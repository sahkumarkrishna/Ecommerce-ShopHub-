const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { productValidation, productUpdateValidation, stockUpdateValidation, bulkUpdateValidation } = require('../validators/productValidator');

router.use(protect);

router.get('/', authorize('client', 'admin'), productController.getProducts);
router.get('/stats', authorize('client', 'admin'), productController.getProductStats);
router.get('/categories', authorize('client', 'admin'), productController.getCategories);
router.get('/low-stock', authorize('client', 'admin'), productController.getLowStockProducts);
router.get('/search', authorize('client', 'field_sales_officer', 'admin'), productController.searchProducts);
router.get('/catalog/:id', authorize('client', 'field_sales_officer', 'admin'), productController.getCatalogProduct);
router.get('/:id', authorize('client', 'admin'), productController.getProduct);

router.post('/', authorize('client', 'admin'), productValidation, validate, productController.createProduct);
router.put('/bulk', authorize('client', 'admin'), bulkUpdateValidation, validate, productController.bulkUpdateProducts);
router.put('/:id', authorize('client', 'admin'), productUpdateValidation, validate, productController.updateProduct);
router.delete('/:id', authorize('client', 'admin'), productController.deleteProduct);
router.put('/:id/stock', authorize('client', 'admin'), stockUpdateValidation, validate, productController.updateStock);

module.exports = router;
