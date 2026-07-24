const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const CMSPage = require('../../../models/CMSPage');
const { getPool } = require('../../../config/db');

// @desc    Create CMS page
// @route   POST /api/v1/cms
// @access  Private (Admin)
exports.createPage = asyncHandler(async (req, res, next) => {
  const { title, slug, content, excerpt, type, category, tags, featuredImage, metaTitle, metaDescription, sortOrder } = req.body;

  if (!title || !content) {
    return next(new ErrorResponse('Title and content are required', 400));
  }

  const generateSlug = (text) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  };

  const pageSlug = slug || generateSlug(title);

  const existingSlug = await CMSPage.findOne({ slug: pageSlug });
  if (existingSlug) {
    return next(new ErrorResponse('A page with this slug already exists', 400));
  }

  const page = await CMSPage.create({
    title,
    slug: pageSlug,
    content,
    excerpt,
    type: type || 'page',
    category,
    tags,
    featuredImage,
    author: req.user.id,
    metaTitle,
    metaDescription,
    sortOrder,
  });

  res.status(201).json({ success: true, data: page });
});

// @desc    Get all CMS pages
// @route   GET /api/v1/cms
// @access  Private (Admin)
exports.getPages = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, type, status, search, sort = '-createdAt' } = req.query;

  const conditions = [];
  const params = [];
  if (type) { conditions.push('p.type = ?'); params.push(type); }
  if (status) { conditions.push('p.status = ?'); params.push(status); }
  if (search) {
    conditions.push('(p.title LIKE ? OR p.content LIKE ? OR p.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [pages] = await pool.query(
    `SELECT p.*, u.name as author_name, u.email as author_email
     FROM cms_pages p
     LEFT JOIN users u ON p.author = u.id
     ${whereClause}
     ORDER BY p.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM cms_pages p ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = pages.map(p => ({
    ...p,
    author: p.author ? { _id: p.author, name: p.author_name, email: p.author_email } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Get single CMS page by ID
// @route   GET /api/v1/cms/:id
// @access  Private (Admin)
exports.getPage = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT p.*, u.name as author_name, u.email as author_email
     FROM cms_pages p
     LEFT JOIN users u ON p.author = u.id
     WHERE p.id = ?`,
    [req.params.id]
  );
  const page = rows[0] || null;
  if (!page) {
    return next(new ErrorResponse('Page not found', 404));
  }
  page.author = page.author ? { _id: page.author, name: page.author_name, email: page.author_email } : null;
  res.status(200).json({ success: true, data: page });
});

// @desc    Update CMS page
// @route   PUT /api/v1/cms/:id
// @access  Private (Admin)
exports.updatePage = asyncHandler(async (req, res, next) => {
  const page = await CMSPage.findById(req.params.id);
  if (!page) {
    return next(new ErrorResponse('Page not found', 404));
  }

  const allowedUpdates = ['title', 'slug', 'content', 'excerpt', 'type', 'category', 'tags', 'featuredImage', 'status', 'metaTitle', 'metaDescription', 'sortOrder'];

  if (req.body.slug && req.body.slug !== page.slug) {
    const existingSlug = await CMSPage.findOne('slug = ? AND id != ?', [req.body.slug, page.id]);
    if (existingSlug) {
      return next(new ErrorResponse('A page with this slug already exists', 400));
    }
  }

  const updateData = {};
  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  });

  if (req.body.status === 'published' && page.status !== 'published') {
    updateData.publishedAt = new Date();
  }

  const updated = await CMSPage.update(page.id, updateData);

  res.status(200).json({ success: true, data: updated });
});

// @desc    Delete CMS page
// @route   DELETE /api/v1/cms/:id
// @access  Private (Admin)
exports.deletePage = asyncHandler(async (req, res, next) => {
  const page = await CMSPage.findById(req.params.id);
  if (!page) {
    return next(new ErrorResponse('Page not found', 404));
  }

  await CMSPage.delete(page.id);
  res.status(200).json({ success: true, message: 'Page deleted' });
});

// @desc    Get content by type
// @route   GET /api/v1/cms/type/:type
// @access  Private (Admin)
exports.getByType = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  const { page = 1, limit = 20, status, sort = 'sortOrder' } = req.query;

  const validTypes = ['page', 'blog', 'faq', 'help', 'training', 'terms', 'privacy', 'landing'];
  if (!validTypes.includes(type)) {
    return next(new ErrorResponse(`Invalid type. Must be one of: ${validTypes.join(', ')}`, 400));
  }

  const conditions = ['p.type = ?'];
  const params = [type];
  if (status) { conditions.push('p.status = ?'); params.push(status); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [pages] = await pool.query(
    `SELECT p.*, u.name as author_name, u.email as author_email
     FROM cms_pages p
     LEFT JOIN users u ON p.author = u.id
     ${whereClause}
     ORDER BY p.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'ASC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM cms_pages p ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = pages.map(p => ({
    ...p,
    author: p.author ? { _id: p.author, name: p.author_name, email: p.author_email } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Get single page by slug
// @route   GET /api/v1/cms/slug/:slug
// @access  Private (Admin) or Public for published
exports.getBySlug = asyncHandler(async (req, res, next) => {
  const { slug } = req.params;

  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT p.*, u.name as author_name, u.email as author_email
     FROM cms_pages p
     LEFT JOIN users u ON p.author = u.id
     WHERE p.slug = ?`,
    [slug]
  );
  const page = rows[0] || null;

  if (!page) {
    return next(new ErrorResponse('Page not found', 404));
  }

  if (page.status !== 'published' && (!req.user || !['admin', 'super_admin'].includes(req.user.role))) {
    return next(new ErrorResponse('Page not found', 404));
  }

  page.author = page.author ? { _id: page.author, name: page.author_name, email: page.author_email } : null;

  const views = (page.views || 0) + 1;
  await CMSPage.update(page.id, { views });

  res.status(200).json({ success: true, data: page });
});

// @desc    Get published pages (public)
// @route   GET /api/v1/cms/published
// @access  Public
exports.getPublished = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, type, category, search, sort = '-publishedAt' } = req.query;

  const conditions = ['p.status = ?'];
  const params = ['published'];
  if (type) { conditions.push('p.type = ?'); params.push(type); }
  if (category) { conditions.push('p.category = ?'); params.push(category); }
  if (search) {
    conditions.push('(p.title LIKE ? OR p.content LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [pages] = await pool.query(
    `SELECT p.id, p.title, p.slug, p.content, p.excerpt, p.type, p.category, p.tags,
            p.featured_image, p.published_at, p.views, p.helpful, p.sort_order,
            p.meta_title, p.meta_description,
            u.name as author_name
     FROM cms_pages p
     LEFT JOIN users u ON p.author = u.id
     ${whereClause}
     ORDER BY p.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM cms_pages p ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = pages.map(p => ({
    ...p,
    author: p.author_name ? { name: p.author_name } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Increment views
// @route   PUT /api/v1/cms/:id/views
// @access  Public
exports.incrementViews = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [result] = await pool.query(
    'UPDATE cms_pages SET views = IFNULL(views, 0) + 1 WHERE id = ?',
    [req.params.id]
  );

  if (result.affectedRows === 0) {
    return next(new ErrorResponse('Page not found', 404));
  }

  const [rows] = await pool.query('SELECT views FROM cms_pages WHERE id = ?', [req.params.id]);
  res.status(200).json({ success: true, data: { views: rows[0]?.views || 0 } });
});

// @desc    Mark as helpful / not helpful
// @route   PUT /api/v1/cms/:id/helpful
// @access  Public
exports.markHelpful = asyncHandler(async (req, res, next) => {
  const { helpful } = req.body;

  if (helpful === undefined) {
    return next(new ErrorResponse('helpful field (boolean) is required', 400));
  }

  const pool = getPool();
  const column = helpful ? 'helpful' : 'not_helpful';
  const [result] = await pool.query(
    `UPDATE cms_pages SET ${column} = IFNULL(${column}, 0) + 1 WHERE id = ?`,
    [req.params.id]
  );

  if (result.affectedRows === 0) {
    return next(new ErrorResponse('Page not found', 404));
  }

  const [rows] = await pool.query('SELECT helpful, not_helpful FROM cms_pages WHERE id = ?', [req.params.id]);
  res.status(200).json({
    success: true,
    data: { helpful: rows[0]?.helpful || 0, notHelpful: rows[0]?.not_helpful || 0 },
  });
});

// @desc    Search content
// @route   GET /api/v1/cms/search
// @access  Public
exports.search = asyncHandler(async (req, res, next) => {
  const { q, page = 1, limit = 20, type } = req.query;

  if (!q || q.trim().length === 0) {
    return next(new ErrorResponse('Search query is required', 400));
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const conditions = ["p.status = 'published'", "(p.title LIKE ? OR p.content LIKE ? OR p.excerpt LIKE ? OR p.tags LIKE ?)"];
  const params = [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`];
  if (type) { conditions.push('p.type = ?'); params.push(type); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const pool = getPool();
  const [pages] = await pool.query(
    `SELECT p.id, p.title, p.slug, p.excerpt, p.type, p.category, p.tags,
            p.featured_image, p.published_at, p.views, p.helpful
     FROM cms_pages p
     ${whereClause}
     ORDER BY p.views DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM cms_pages p ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  res.status(200).json({
    success: true,
    count: pages.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: pages,
  });
});
