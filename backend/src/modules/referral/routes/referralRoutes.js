const express = require('express');
const router = express.Router();
const referralController = require('../controllers/referralController');
const { protect, authorize } = require('../../../middleware/auth');

// All routes require authentication
router.use(protect);

// User routes
router.get('/my-code', referralController.getMyReferralCode);
router.get('/my-referrals', referralController.getMyReferrals);
router.get('/stats', referralController.getReferralStats);
router.get('/chain', referralController.getReferralChain);
router.get('/leaderboard', referralController.getReferralLeaderboard);

// Admin/System routes
router.post('/process-bonus', authorize('super_admin', 'admin'), referralController.processReferralBonus);

module.exports = router;
