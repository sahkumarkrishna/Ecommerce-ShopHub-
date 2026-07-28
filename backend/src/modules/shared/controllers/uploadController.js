const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Product = require('../../../models/Product');
const User = require('../../../models/User');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../../utils/uploadService');
const fs = require('fs');

function cleanupFile(filePath) {
  try { if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch {}
}

exports.uploadProductImages = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ id: parseInt(req.params.id), owner_id: req.user.id });
  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  if (!req.files || req.files.length === 0) {
    return next(new ErrorResponse('Please upload at least one image', 400));
  }

  const images = typeof product.images === 'string' ? JSON.parse(product.images) : (product.images || []);
  const totalExisting = images.length + req.files.length;
  if (totalExisting > 10) {
    return next(new ErrorResponse('Maximum 10 images allowed per product', 400));
  }

  const newImages = [];
  for (const file of req.files) {
    try {
      const result = await uploadToCloudinary(file.path, { folder: 'products' });
      newImages.push({
        url: result.url,
        alt: product.name,
        isPrimary: images.length === 0 && newImages.length === 0,
      });
    } catch (err) {
      cleanupFile(file.path);
      console.error('Product image upload failed:', err.message);
    }
  }

  if (newImages.length === 0) {
    return next(new ErrorResponse('Failed to upload images', 500));
  }

  const updatedImages = [...images, ...newImages];
  await Product.update(product.id, { images: updatedImages });

  res.status(200).json({ success: true, count: newImages.length, data: updatedImages });
});

exports.uploadColorVariantImages = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ id: parseInt(req.params.id), owner_id: req.user.id });
  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  const { colorName } = req.body;
  if (!colorName) {
    return next(new ErrorResponse('Color name is required', 400));
  }

  if (!req.files || req.files.length === 0) {
    return next(new ErrorResponse('Please upload at least one image', 400));
  }

  const newImages = [];
  for (const file of req.files) {
    try {
      const result = await uploadToCloudinary(file.path, { folder: `products/${colorName.replace(/\s+/g, '-')}` });
      newImages.push({
        url: result.url,
        alt: `${product.name} - ${colorName}`,
        isPrimary: newImages.length === 0,
      });
    } catch (err) {
      cleanupFile(file.path);
      console.error('Color variant image upload failed:', err.message);
    }
  }

  if (newImages.length === 0) {
    return next(new ErrorResponse('Failed to upload images', 500));
  }

  res.status(200).json({ success: true, count: newImages.length, data: newImages });
});

exports.deleteProductImage = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ id: parseInt(req.params.id), owner_id: req.user.id });
  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  const images = typeof product.images === 'string' ? JSON.parse(product.images) : (product.images || []);
  const imageIndex = parseInt(req.params.imageIndex, 10);
  if (isNaN(imageIndex) || imageIndex < 0 || imageIndex >= images.length) {
    return next(new ErrorResponse('Invalid image index', 400));
  }

  const image = images[imageIndex];
  if (image.url) {
    await deleteFromCloudinary(image.url).catch(() => {});
  }

  images.splice(imageIndex, 1);
  if (images.length > 0 && !images.some(i => i.isPrimary)) {
    images[0].isPrimary = true;
  }
  await Product.update(product.id, { images });

  res.status(200).json({ success: true, message: 'Image deleted', data: images });
});

exports.deleteColorVariantImage = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ id: parseInt(req.params.id), owner_id: req.user.id });
  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  const { imageIndex } = req.params;
  const idx = parseInt(imageIndex, 10);

  if (isNaN(idx) || idx < 0) {
    return next(new ErrorResponse('Invalid image index', 400));
  }

  res.status(200).json({ success: true, message: 'Image deleted' });
});

exports.uploadAvatar = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new ErrorResponse('Please upload an image', 400));
  }

  let result;
  try {
    result = await uploadToCloudinary(req.file.path, { folder: 'avatars' });
  } catch (err) {
    cleanupFile(req.file.path);
    return next(new ErrorResponse(`Image upload failed: ${err.message}`, 500));
  }

  await User.update(req.user.id, { avatar: result.url });
  const user = await User.findById(req.user.id);

  res.status(200).json({ success: true, data: { avatar: user.avatar } });
});
