const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { createReviewValidation, updateReviewValidation, replyValidation } = require('../validators/reviewValidator');

router.get('/product/:productId', reviewController.getProductReviews);
router.get('/my', protect, reviewController.getMyReviews);

router.post('/', protect, createReviewValidation, validate, reviewController.createReview);

router.put('/:id', protect, updateReviewValidation, validate, reviewController.updateReview);
router.delete('/:id', protect, reviewController.deleteReview);
router.put('/:id/helpful', protect, reviewController.markHelpful);

router.post('/:id/reply', protect, authorize('super_admin', 'admin', 'client'), replyValidation, validate, reviewController.replyToReview);

module.exports = router;
