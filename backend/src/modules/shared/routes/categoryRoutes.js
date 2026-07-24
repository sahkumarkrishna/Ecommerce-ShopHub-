const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../../middleware/auth');
const { getCategories, getCategory, getCategoryTree, createCategory, updateCategory, deleteCategory } = require('../controllers/categoryController');

router.get('/tree', getCategoryTree);

router.get('/', getCategories);
router.get('/:idOrSlug', getCategory);

router.use(protect);
router.use(authorize('admin', 'super_admin'));

router.post('/', createCategory);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;
