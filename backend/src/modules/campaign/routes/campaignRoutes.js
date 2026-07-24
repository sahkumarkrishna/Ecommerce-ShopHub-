const express = require('express');
const router = express.Router();
const campaignController = require('../controllers/campaignController');
const { protect, authorize } = require('../../../middleware/auth');

// Public tracking route
router.put('/:id/track', campaignController.trackDelivery);

router.use(protect);

// User routes
router.get('/my', campaignController.getMyCampaigns);

// Admin routes
router.get('/stats/overview', authorize('super_admin', 'admin'), campaignController.getCampaignOverview);

router
  .route('/')
  .get(authorize('super_admin', 'admin'), campaignController.getCampaigns)
  .post(authorize('super_admin', 'admin'), campaignController.createCampaign);

router
  .route('/:id')
  .get(authorize('super_admin', 'admin'), campaignController.getCampaign)
  .put(authorize('super_admin', 'admin'), campaignController.updateCampaign)
  .delete(authorize('super_admin', 'admin'), campaignController.deleteCampaign);

router.get('/:id/stats', authorize('super_admin', 'admin'), campaignController.getCampaignStats);

router.put('/:id/schedule', authorize('super_admin', 'admin'), campaignController.scheduleCampaign);
router.put('/:id/pause', authorize('super_admin', 'admin'), campaignController.pauseCampaign);
router.put('/:id/resume', authorize('super_admin', 'admin'), campaignController.resumeCampaign);
router.put('/:id/complete', authorize('super_admin', 'admin'), campaignController.completeCampaign);

module.exports = router;
