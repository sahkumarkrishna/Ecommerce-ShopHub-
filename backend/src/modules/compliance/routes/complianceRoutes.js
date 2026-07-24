const express = require('express');
const router = express.Router();
const complianceController = require('../controllers/complianceController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);

// User routes
router.get('/verifications/my', complianceController.getMyVerifications);
router.post('/verifications', complianceController.submitVerification);

// Admin routes
router.get('/verifications', authorize('admin', 'super_admin'), complianceController.getAllVerifications);
router.get('/verifications/stats', authorize('admin', 'super_admin'), complianceController.getVerificationStats);
router.put('/verifications/:id/verify', authorize('admin', 'super_admin'), complianceController.verifyDocument);

router.get('/audit-logs', authorize('admin', 'super_admin'), complianceController.getAuditLogs);
router.get('/audit-logs/:id', authorize('admin', 'super_admin'), complianceController.getAuditLogById);
router.post('/audit-logs', authorize('admin', 'super_admin'), complianceController.createAuditLog);

router.get('/expiry-alerts', authorize('admin', 'super_admin'), complianceController.getDocumentExpiryAlerts);
router.get('/dashboard', authorize('admin', 'super_admin'), complianceController.getComplianceDashboard);

module.exports = router;
