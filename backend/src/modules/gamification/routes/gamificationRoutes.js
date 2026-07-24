const express = require('express');
const router = express.Router();
const gamificationController = require('../controllers/gamificationController');
const { protect, authorize } = require('../../../middleware/auth');

// All gamification routes require authentication
router.use(protect);

// ============================================================
// BADGES
// ============================================================

// Admin badge management
router.post('/badges', authorize('super_admin', 'admin'), gamificationController.createBadge);
router.get('/badges', gamificationController.getAllBadges);
router.put('/badges/:id', authorize('super_admin', 'admin'), gamificationController.updateBadge);
router.delete('/badges/:id', authorize('super_admin', 'admin'), gamificationController.deleteBadge);

// ============================================================
// ACHIEVEMENTS
// ============================================================

router.get('/achievements', gamificationController.getMyAchievements);
router.post('/achievements/award', authorize('super_admin', 'admin'), gamificationController.awardBadge);

// ============================================================
// LEADERBOARD
// ============================================================

router.get('/leaderboard', gamificationController.getLeaderboard);
router.get('/leaderboard/me', gamificationController.getMyRank);
router.post('/leaderboard/update', authorize('super_admin', 'admin'), gamificationController.updateLeaderboard);

// ============================================================
// MISSIONS
// ============================================================

// Admin mission management
router.post('/missions', authorize('super_admin', 'admin'), gamificationController.createMission);
router.get('/missions', gamificationController.getAllMissions);
router.put('/missions/:id', authorize('super_admin', 'admin'), gamificationController.updateMission);
router.delete('/missions/:id', authorize('super_admin', 'admin'), gamificationController.deleteMission);

// User missions
router.get('/missions/my', gamificationController.getMyMissions);
router.post('/missions/:id/join', gamificationController.joinMission);
router.put('/missions/:missionId/progress', authorize('super_admin', 'admin'), gamificationController.updateMissionProgress);

// ============================================================
// STREAK
// ============================================================

router.get('/streak', gamificationController.getStreak);
router.post('/streak/update', gamificationController.updateStreak);

// ============================================================
// LEVEL
// ============================================================

router.get('/level', gamificationController.getMyLevel);

// ============================================================
// DASHBOARD (Admin)
// ============================================================

router.get('/dashboard', authorize('super_admin', 'admin'), gamificationController.getGamificationDashboard);

module.exports = router;
