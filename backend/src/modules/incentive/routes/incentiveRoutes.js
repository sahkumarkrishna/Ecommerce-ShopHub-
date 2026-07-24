const express = require('express');
const router = express.Router();
const incentiveController = require('../controllers/incentiveController');
const { protect, authorize } = require('../../../middleware/auth');

// All routes require authentication
router.use(protect);

// User routes
router.get('/eligibility', incentiveController.checkEligibility);
router.post('/claim/:ruleId', incentiveController.claimIncentive);
router.get('/my', incentiveController.getMyIncentives);

// Admin routes
router.get('/stats', authorize('super_admin', 'admin'), incentiveController.getIncentiveStats);
router.get('/payouts', authorize('super_admin', 'admin'), incentiveController.getAllIncentives);
router.put('/payouts/:id/process', authorize('super_admin', 'admin'), incentiveController.processIncentive);
router.post('/auto-process', authorize('super_admin'), incentiveController.autoProcessMonthly);

// Rule management (admin)
router.route('/rules')
  .get(authorize('super_admin', 'admin'), incentiveController.getAllRules)
  .post(authorize('super_admin', 'admin'), incentiveController.createRule);

router.route('/rules/:id')
  .get(authorize('super_admin', 'admin'), incentiveController.getRuleById)
  .put(authorize('super_admin', 'admin'), incentiveController.updateRule)
  .delete(authorize('super_admin'), incentiveController.deleteRule);

module.exports = router;
