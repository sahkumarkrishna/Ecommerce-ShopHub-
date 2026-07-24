const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Category = require('../../../models/Category');
const Product = require('../../../models/Product');

exports.getCategories = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, parent, isActive, search } = req.query;

  const conditions = [];
  const params = [];

  if (parent !== undefined) {
    conditions.push('parent_id = ?');
    params.push(parent === 'null' ? null : parent);
  }
  if (isActive !== undefined) {
    conditions.push('isActive = ?');
    params.push(isActive === 'true');
  }
  if (search) {
    conditions.push('(name LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const where = conditions.length > 0 ? conditions.join(' AND ') : '';

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const [categories, total] = await Promise.all([
    Category.find(where, params, { orderBy: 'sortOrder, name', limit: limitNum, offset: skip }),
    Category.countDocuments(where, params),
  ]);

  res.status(200).json({
    success: true,
    count: categories.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: categories,
  });
});

exports.getCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findOne({ slug: req.params.idOrSlug });

  if (!category) {
    return next(new ErrorResponse('Category not found', 404));
  }

  res.status(200).json({ success: true, data: category });
});

exports.getCategoryTree = asyncHandler(async (req, res, next) => {
  const categories = await Category.find({ isActive: true }, [], { orderBy: 'sortOrder, name' });

  const roots = categories.filter(c => !c.parent_id);

  res.status(200).json({ success: true, data: roots });
});

exports.createCategory = asyncHandler(async (req, res, next) => {
  const { name, description, icon, image_url, parent_id, sortOrder, isActive } = req.body;

  let ancestors = [];
  if (parent_id) {
    const parentCat = await Category.findById(parent_id);
    if (!parentCat) {
      return next(new ErrorResponse('Parent category not found', 404));
    }
    ancestors = [
      ...(parentCat.ancestors || []).map(a => ({ id: a.id, name: a.name, slug: a.slug })),
      { id: parentCat.id, name: parentCat.name, slug: parentCat.slug },
    ];
  }

  const category = await Category.create({
    name, description, icon, image_url, parent_id: parent_id || null,
    ancestors, sortOrder: sortOrder || 0, isActive: isActive !== false,
  });

  res.status(201).json({ success: true, data: category });
});

exports.updateCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return next(new ErrorResponse('Category not found', 404));
  }

  const { name, description, icon, image_url, parent_id, sortOrder, isActive } = req.body;

  const updateData = {};

  if (parent_id && parent_id !== category.parent_id) {
    if (String(parent_id) === String(category.id)) {
      return next(new ErrorResponse('Category cannot be its own parent', 400));
    }
    const parentCat = await Category.findById(parent_id);
    if (!parentCat) {
      return next(new ErrorResponse('Parent category not found', 404));
    }
    updateData.parent_id = parent_id;
    updateData.ancestors = [
      ...(parentCat.ancestors || []).map(a => ({ id: a.id, name: a.name, slug: a.slug })),
      { id: parentCat.id, name: parentCat.name, slug: parentCat.slug },
    ];
  }

  if (name) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (icon) updateData.icon = icon;
  if (image_url) updateData.image_url = image_url;
  if (sortOrder !== undefined) updateData.sortOrder = sortOrder;
  if (isActive !== undefined) updateData.isActive = isActive;

  await Category.update(category.id, updateData);
  const updatedCategory = await Category.findById(category.id);

  res.status(200).json({ success: true, data: updatedCategory });
});

exports.deleteCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return next(new ErrorResponse('Category not found', 404));
  }

  const childCount = await Category.countDocuments({ parent_id: category.id });
  if (childCount > 0) {
    return next(new ErrorResponse('Cannot delete category with subcategories. Remove subcategories first.', 400));
  }

  const productCount = await Product.countDocuments({ category: category.name });
  if (productCount > 0) {
    return next(new ErrorResponse(`Cannot delete category with ${productCount} products. Reassign products first.`, 400));
  }

  await Category.delete(category.id);
  res.status(200).json({ success: true, message: 'Category deleted' });
});

exports.updateProductCount = asyncHandler(async (req, res, next) => {
  const categories = await Category.find({});
  for (const cat of categories) {
    const count = await Product.countDocuments({ category: cat.name, status: 'active' });
    await Category.update(cat.id, { productCount: count });
  }
  res.status(200).json({ success: true, message: 'Product counts updated' });
});
