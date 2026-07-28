const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Product = require('../../../models/Product');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

function computeTotalStock(colorVariants) {
  if (!colorVariants || !Array.isArray(colorVariants) || colorVariants.length === 0) return 0;
  return colorVariants.reduce((total, cv) => {
    if (!cv.sizes || !Array.isArray(cv.sizes)) return total;
    return total + cv.sizes.reduce((s, sz) => s + (sz.stock || 0), 0);
  }, 0);
}

async function enrichProductWithVariants(product) {
  if (!product) return null;
  const variants = await Product.getWithVariants(product.id);
  return variants || product;
}

async function enrichProductsWithVariants(products) {
  return Promise.all(products.map(p => enrichProductWithVariants(p)));
}

exports.getProducts = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, search, category, status, approval_status, sort = '-created_at', lowStock, featured, brand } = req.query;
  const conditions = ['owner_id = ?'];
  const params = [req.user.id];

  if (search) { conditions.push('(name LIKE ? OR description LIKE ? OR sku LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (category) { conditions.push('category = ?'); params.push(category); }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (approval_status) { conditions.push('approval_status = ?'); params.push(approval_status); }
  if (brand) { conditions.push('brand LIKE ?'); params.push(`%${brand}%`); }
  if (featured === 'true') { conditions.push('isFeatured = ?'); params.push(true); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const [products, total] = await Promise.all([
    Product.find(whereClause, params, { limit: limitNum, offset, orderBy }),
    Product.count(whereClause, params),
  ]);

  let enrichedProducts = await enrichProductsWithVariants(products);

  if (lowStock === 'true') {
    enrichedProducts = enrichedProducts.filter(p => {
      const totalStock = computeTotalStock(p.colorVariants);
      return totalStock <= (p.lowStockThreshold || 10);
    });
  }

  // Fetch owner data for each product
  const ownerIds = [...new Set(enrichedProducts.map(p => p.owner_id))];
  const owners = {};
  await Promise.all(ownerIds.map(async (id) => {
    const owner = await User.findById(id);
    if (owner) owners[id] = { id: owner.id, name: owner.name, email: owner.email, company_name: owner.company_name };
  }));
  enrichedProducts = enrichedProducts.map(p => ({ ...p, owner: owners[p.owner_id] || null }));

  res.status(200).json({ success: true, count: enrichedProducts.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, hasNextPage: pageNum < Math.ceil(total / limitNum), hasPrevPage: pageNum > 1, data: enrichedProducts });
});

exports.getProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!product) return next(new ErrorResponse('Product not found', 404));
  const enriched = await enrichProductWithVariants(product);
  const owner = await User.findById(product.owner_id);
  enriched.owner = owner ? { id: owner.id, name: owner.name, email: owner.email, company_name: owner.company_name } : null;
  res.status(200).json({ success: true, data: enriched });
});

exports.createProduct = asyncHandler(async (req, res, next) => {
  req.body.owner_id = req.user.id;
  req.body.approval_status = 'pending';
  if (!req.body.sku) req.body.sku = `SKU-${Date.now()}`;
  if (!req.body.description) req.body.description = '';

  if (req.body.colorVariants && req.body.colorVariants.length > 0) {
    req.body.stock = computeTotalStock(req.body.colorVariants);
  }

  const productData = { ...req.body };
  delete productData.colorVariants;
  const product = await Product.create(productData);

  if (req.body.colorVariants && req.body.colorVariants.length > 0) {
    for (const cv of req.body.colorVariants) {
      const [cvResult] = await Product.pool.query(
        'INSERT INTO product_color_variants (product_id, name, hexCode, isActive) VALUES (?, ?, ?, ?)',
        [product.id, cv.name, cv.hexCode || null, cv.isActive !== false]
      );
      const cvId = cvResult.insertId;
      if (cv.images && cv.images.length > 0) {
        for (let i = 0; i < cv.images.length; i++) {
          const img = cv.images[i];
          await Product.pool.query(
            'INSERT INTO product_variant_images (colorVariant_id, url, alt, isPrimary) VALUES (?, ?, ?, ?)',
            [cvId, img.url, img.alt || '', i === 0 ? true : (img.isPrimary || false)]
          );
        }
      }
      if (cv.sizes && cv.sizes.length > 0) {
        for (const sz of cv.sizes) {
          await Product.pool.query(
            'INSERT INTO product_variant_sizes (colorVariant_id, name, sku, price, compareAtPrice, stock, isActive) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [cvId, sz.name, sz.sku || null, sz.price || null, sz.compareAtPrice || null, sz.stock || 0, sz.isActive !== false]
          );
        }
      }
    }
  }

  const enriched = await Product.getWithVariants(product.id);
  res.status(201).json({ success: true, data: enriched });
});

exports.updateProduct = asyncHandler(async (req, res, next) => {
  let product = await Product.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!product) return next(new ErrorResponse('Product not found', 404));

  if (req.body.colorVariants && req.body.colorVariants.length > 0) {
    req.body.stock = computeTotalStock(req.body.colorVariants);
  }

  const updateData = { ...req.body };
  delete updateData.colorVariants;
  updateData.approval_status = 'pending';
  updateData.approval_note = null;

  await Product.update(req.params.id, updateData);

  if (req.body.colorVariants && req.body.colorVariants.length > 0) {
    await Product.pool.query('DELETE FROM product_variant_images WHERE colorVariant_id IN (SELECT id FROM product_color_variants WHERE product_id = ?)', [req.params.id]);
    await Product.pool.query('DELETE FROM product_variant_sizes WHERE colorVariant_id IN (SELECT id FROM product_color_variants WHERE product_id = ?)', [req.params.id]);
    await Product.pool.query('DELETE FROM product_color_variants WHERE product_id = ?', [req.params.id]);

    for (const cv of req.body.colorVariants) {
      const [cvResult] = await Product.pool.query(
        'INSERT INTO product_color_variants (product_id, name, hexCode, isActive) VALUES (?, ?, ?, ?)',
        [req.params.id, cv.name, cv.hexCode || null, cv.isActive !== false]
      );
      const cvId = cvResult.insertId;
      if (cv.images && cv.images.length > 0) {
        for (let i = 0; i < cv.images.length; i++) {
          const img = cv.images[i];
          await Product.pool.query(
            'INSERT INTO product_variant_images (colorVariant_id, url, alt, isPrimary) VALUES (?, ?, ?, ?)',
            [cvId, img.url, img.alt || '', i === 0 ? true : (img.isPrimary || false)]
          );
        }
      }
      if (cv.sizes && cv.sizes.length > 0) {
        for (const sz of cv.sizes) {
          await Product.pool.query(
            'INSERT INTO product_variant_sizes (colorVariant_id, name, sku, price, compareAtPrice, stock, isActive) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [cvId, sz.name, sz.sku || null, sz.price || null, sz.compareAtPrice || null, sz.stock || 0, sz.isActive !== false]
          );
        }
      }
    }
  }

  const updated = await Product.getWithVariants(req.params.id);
  res.status(200).json({ success: true, data: updated });
});

exports.deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!product) return next(new ErrorResponse('Product not found', 404));
  await Product.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Product deleted successfully' });
});

exports.getCategories = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [categories] = await pool.query(
    'SELECT category, COUNT(*) as count FROM products WHERE owner_id = ? GROUP BY category ORDER BY count DESC',
    [req.user.id]
  );
  res.status(200).json({ success: true, data: categories });
});

exports.getLowStockProducts = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [products] = await pool.query(
    'SELECT * FROM products WHERE owner_id = ? AND trackInventory = TRUE AND stock <= lowStockThreshold AND status = ? ORDER BY stock ASC',
    [req.user.id, 'active']
  );
  const enriched = await enrichProductsWithVariants(products);
  res.status(200).json({ success: true, count: enriched.length, data: enriched });
});

exports.updateStock = asyncHandler(async (req, res, next) => {
  const { stock, operation = 'set', colorName, sizeName } = req.body;
  let product = await Product.findOne('id = ? AND owner_id = ?', [req.params.id, req.user.id]);
  if (!product) return next(new ErrorResponse('Product not found', 404));
  if (!product.trackInventory) return next(new ErrorResponse('Inventory tracking is disabled for this product', 400));

  if (colorName && sizeName) {
    const [cvRows] = await Product.pool.query(
      'SELECT id FROM product_color_variants WHERE product_id = ? AND name = ?', [req.params.id, colorName]
    );
    if (!cvRows.length) return next(new ErrorResponse('Color variant not found', 404));

    const [szRows] = await Product.pool.query(
      'SELECT * FROM product_variant_sizes WHERE colorVariant_id = ? AND name = ?', [cvRows[0].id, sizeName]
    );
    if (!szRows.length) return next(new ErrorResponse('Size variant not found', 404));

    let newStock = szRows[0].stock || 0;
    if (operation === 'add') newStock += stock;
    else if (operation === 'subtract') newStock -= stock;
    else newStock = stock;
    if (newStock < 0) return next(new ErrorResponse('Stock cannot be negative', 400));

    await Product.pool.query('UPDATE product_variant_sizes SET stock = ? WHERE id = ?', [newStock, szRows[0].id]);

    const updatedProduct = await Product.getWithVariants(req.params.id);
    const totalStock = computeTotalStock(updatedProduct.colorVariants);
    await Product.update(req.params.id, { stock: totalStock });

    res.status(200).json({ success: true, data: updatedProduct });
  } else {
    let newStock = product.stock;
    if (operation === 'add') newStock += stock;
    else if (operation === 'subtract') newStock -= stock;
    else newStock = stock;
    if (newStock < 0) return next(new ErrorResponse('Stock cannot be negative', 400));

    await Product.update(req.params.id, { stock: newStock });
    const updated = await Product.getWithVariants(req.params.id);
    res.status(200).json({ success: true, data: updated });
  }
});

exports.bulkUpdateProducts = asyncHandler(async (req, res, next) => {
  const { ids, updates } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) return next(new ErrorResponse('Please provide product IDs', 400));

  const placeholders = ids.map(() => '?').join(',');
  const pool = getPool();
  const [products] = await pool.query(
    `SELECT id FROM products WHERE id IN (${placeholders}) AND owner_id = ?`,
    [...ids, req.user.id]
  );
  if (products.length !== ids.length) return next(new ErrorResponse('One or more products not found or unauthorized', 404));

  let modifiedCount = 0;
  for (const id of ids) {
    await Product.update(id, updates);
    modifiedCount++;
  }
  res.status(200).json({ success: true, message: `${modifiedCount} products updated`, modifiedCount });
});

exports.getProductStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();

  const [stats] = await pool.query(`
    SELECT
      COUNT(*) as totalProducts,
      COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) as activeProducts,
      COALESCE(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END), 0) as draftProducts,
      COALESCE(SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END), 0) as inactiveProducts,
      COALESCE(SUM(stock), 0) as totalStock,
      COALESCE(SUM(stock * price), 0) as totalValue,
      COALESCE(SUM(CASE WHEN trackInventory = TRUE AND stock <= lowStockThreshold THEN 1 ELSE 0 END), 0) as lowStockCount,
      COALESCE(SUM(CASE WHEN isFeatured = TRUE THEN 1 ELSE 0 END), 0) as featuredCount
    FROM products WHERE owner_id = ?
  `, [req.user.id]);

  const [categoryStats] = await pool.query(`
    SELECT category, COUNT(*) as count, COALESCE(SUM(stock), 0) as totalStock
    FROM products WHERE owner_id = ? AND status = 'active'
    GROUP BY category ORDER BY count DESC LIMIT 10
  `, [req.user.id]);

  res.status(200).json({ success: true, data: { overview: stats[0] || { totalProducts: 0, activeProducts: 0, draftProducts: 0, inactiveProducts: 0, totalStock: 0, totalValue: 0, lowStockCount: 0, featuredCount: 0 }, byCategory: categoryStats } });
});

exports.searchProducts = asyncHandler(async (req, res, next) => {
  const { q, category, minPrice, maxPrice, inStock, page = 1, limit = 20, color, size } = req.query;
  const conditions = ["status = 'active'"];
  const params = [];

  if (req.user.role === 'client') { conditions.push('owner_id = ?'); params.push(req.user.id); }
  if (q) { conditions.push('(name LIKE ? OR description LIKE ? OR sku LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (category) { conditions.push('category = ?'); params.push(category); }
  if (minPrice) { conditions.push('price >= ?'); params.push(parseFloat(minPrice)); }
  if (maxPrice) { conditions.push('price <= ?'); params.push(parseFloat(maxPrice)); }
  if (inStock === 'true') { conditions.push('(trackInventory = FALSE OR (trackInventory = TRUE AND stock > 0))'); }

  const whereClause = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(whereClause, params, { limit: limitNum, offset, orderBy: 'isFeatured DESC, created_at DESC' }),
    Product.count(whereClause, params),
  ]);

  res.status(200).json({ success: true, count: products.length, total, totalPages: Math.ceil(total / limitNum), currentPage: pageNum, data: products });
});

exports.getCatalogProduct = asyncHandler(async (req, res, next) => {
  const conditions = ['id = ?', "status = 'active'"];
  const params = [req.params.id];
  if (req.user.role === 'client') { conditions.push('owner_id = ?'); params.push(req.user.id); }

  const product = await Product.findOne(conditions.join(' AND '), params);
  if (!product) return next(new ErrorResponse('Product not found', 404));
  const enriched = await Product.getWithVariants(product.id);
  const owner = await User.findById(product.owner_id);
  enriched.owner = owner ? { id: owner.id, name: owner.name, company_name: owner.company_name } : null;
  res.status(200).json({ success: true, data: enriched });
});
