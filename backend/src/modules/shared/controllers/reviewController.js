const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Review = require('../../../models/Review');
const Product = require('../../../models/Product');
const Order = require('../../../models/Order');

// @desc    Get reviews for product
// @route   GET /api/v1/reviews/product/:productId
// @access  Public
exports.getProductReviews = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 10, sort = '-created_at' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  let orderBy = 'r.created_at DESC';
  if (sort) {
    if (sort.startsWith('-')) {
      const field = sort.substring(1);
      orderBy = `r.${field === 'createdAt' ? 'created_at' : field} DESC`;
    } else {
      const field = sort;
      orderBy = `r.${field === 'createdAt' ? 'created_at' : field} ASC`;
    }
  }

  const productId = parseInt(req.params.productId);

  const [reviews, totalRows, allProductReviews] = await Promise.all([
    Review.pool.query(
      `SELECT r.*, u.name AS userName, u.avatar AS userAvatar
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.product_id = ? AND r.isApproved = TRUE
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [productId, limitNum, skip]
    ).then(([rows]) => rows),
    Review.countDocuments({ product_id: productId, isApproved: true }),
    Review.pool.query(
      `SELECT r.*, u.name AS userName FROM reviews r LEFT JOIN users u ON r.user_id = u.id WHERE r.product_id = ? AND r.isApproved = TRUE`,
      [productId]
    ).then(([rows]) => rows),
  ]);

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let averageRating = 0;
  let totalReviews = 0;
  if (allProductReviews.length > 0) {
    totalReviews = allProductReviews.length;
    averageRating = allProductReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
    allProductReviews.forEach(r => { distribution[r.rating] = (distribution[r.rating] || 0) + 1; });
  }

  res.status(200).json({
    success: true,
    count: reviews.length,
    total: typeof totalRows === 'object' && totalRows.length !== undefined ? (totalRows[0]?.total || totalRows) : totalRows,
    totalPages: Math.ceil((typeof totalRows === 'object' && totalRows.length !== undefined ? (totalRows[0]?.total || 0) : totalRows) / limitNum),
    currentPage: pageNum,
    data: reviews,
    stats: {
      averageRating: Math.round(averageRating * 10) / 10 || 0,
      totalReviews: totalReviews || 0,
      distribution,
    },
  });
});

// @desc    Create review
// @route   POST /api/v1/reviews
// @access  Private
exports.createReview = asyncHandler(async (req, res, next) => {
  const { productId, orderId, rating, title, comment, images } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  const existing = await Review.findOne({ product_id: productId, user_id: req.user.id });
  if (existing) {
    return next(new ErrorResponse('You have already reviewed this product', 400));
  }

  let isVerifiedPurchase = false;
  if (orderId) {
    const order = await Order.findOne('id = ? AND client_id = ? AND status IN (?, ?)', [orderId, req.user.id, 'delivered', 'completed']);
    isVerifiedPurchase = !!order;
  }

  const review = await Review.create({
    product_id: productId,
    user_id: req.user.id,
    order_id: orderId,
    rating,
    title,
    comment,
    images: images || [],
    isVerifiedPurchase,
  });

  res.status(201).json({ success: true, data: review });
});

// @desc    Update review
// @route   PUT /api/v1/reviews/:id
// @access  Private
exports.updateReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findOne({ id: parseInt(req.params.id), user_id: req.user.id });
  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  const { rating, title, comment } = req.body;
  const updateData = {};
  if (rating) updateData.rating = rating;
  if (title !== undefined) updateData.title = title;
  if (comment) updateData.comment = comment;

  await Review.update(review.id, updateData);
  const updatedReview = await Review.findById(review.id);

  res.status(200).json({ success: true, data: updatedReview });
});

// @desc    Delete review
// @route   DELETE /api/v1/reviews/:id
// @access  Private
exports.deleteReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findOne({ id: parseInt(req.params.id), user_id: req.user.id });
  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  await Review.delete(review.id);
  res.status(200).json({ success: true, message: 'Review deleted' });
});

// @desc    Mark review as helpful
// @route   PUT /api/v1/reviews/:id/helpful
// @access  Private
exports.markHelpful = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  const helpfulBy = Array.isArray(review.helpfulBy) ? review.helpfulBy : [];
  const userIdStr = String(req.user.id);
  const alreadyMarked = helpfulBy.some(id => String(id) === userIdStr);

  let newHelpfulBy;
  let helpfulCount;

  if (alreadyMarked) {
    newHelpfulBy = helpfulBy.filter(id => String(id) !== userIdStr);
    helpfulCount = Math.max(0, (review.helpfulCount || 0) - 1);
  } else {
    newHelpfulBy = [...helpfulBy, req.user.id];
    helpfulCount = (review.helpfulCount || 0) + 1;
  }

  await Review.update(review.id, { helpfulBy: newHelpfulBy, helpfulCount });
  res.status(200).json({ success: true, data: { helpfulCount } });
});

// @desc    Reply to review (seller/admin)
// @route   POST /api/v1/reviews/:id/reply
// @access  Private (Admin, Client who owns the product)
exports.replyToReview = asyncHandler(async (req, res, next) => {
  const { comment } = req.body;

  const review = await Review.findById(req.params.id);
  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  const product = await Product.findById(review.product_id);
  if (req.user.role !== 'admin' && String(product?.owner_id) !== String(req.user.id)) {
    return next(new ErrorResponse('Not authorized to reply', 403));
  }

  await Review.update(review.id, {
    sellerReply: {
      comment,
      repliedBy: req.user.id,
      repliedAt: new Date(),
    },
  });

  const updatedReview = await Review.findById(review.id);

  res.status(200).json({ success: true, data: updatedReview });
});

// @desc    Get my reviews
// @route   GET /api/v1/reviews/my
// @access  Private
exports.getMyReviews = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total] = await Promise.all([
    Review.find({ user_id: req.user.id }, [], { orderBy: 'created_at DESC', limit: limitNum, offset: skip }),
    Review.countDocuments({ user_id: req.user.id }),
  ]);

  res.status(200).json({
    success: true,
    count: reviews.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: reviews,
  });
});
