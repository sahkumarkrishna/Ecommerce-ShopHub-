const express = require('express');
const router = express.Router();
const cmsController = require('../controllers/cmsController');
const { protect, authorize, optionalAuth } = require('../../../middleware/auth');

// Public routes
router.get('/published', cmsController.getPublished);
router.get('/search', cmsController.search);

router.get('/type/:type', optionalAuth, cmsController.getByType);
router.get('/slug/:slug', optionalAuth, cmsController.getBySlug);

router.put('/:id/views', cmsController.incrementViews);
router.put('/:id/helpful', cmsController.markHelpful);

// Admin routes
router.use(protect);
router.use(authorize('super_admin', 'admin'));

router
  .route('/')
  .get(cmsController.getPages)
  .post(cmsController.createPage);

router
  .route('/:id')
  .get(cmsController.getPage)
  .put(cmsController.updatePage)
  .delete(cmsController.deletePage);

module.exports = router;
