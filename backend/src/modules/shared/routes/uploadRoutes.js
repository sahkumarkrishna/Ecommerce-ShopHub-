const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../../middleware/auth');
const upload = require('../../../middleware/upload');
const { uploadProductImages, uploadColorVariantImages, deleteProductImage, deleteColorVariantImage, uploadAvatar } = require('../controllers/uploadController');

router.use(protect);

router.post('/avatar', upload.single('avatar'), uploadAvatar);
router.post('/products/:id', authorize('client', 'admin', 'super_admin'), upload.array('images', 10), uploadProductImages);
router.post('/products/:id/color', authorize('client', 'admin', 'super_admin'), upload.array('images', 10), uploadColorVariantImages);
router.delete('/products/:id/:imageIndex', authorize('client', 'admin', 'super_admin'), deleteProductImage);
router.delete('/products/:id/color/:colorName/:imageIndex', authorize('client', 'admin', 'super_admin'), deleteColorVariantImage);

module.exports = router;
