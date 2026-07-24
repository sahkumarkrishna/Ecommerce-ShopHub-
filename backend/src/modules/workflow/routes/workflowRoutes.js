const express = require('express');
const router = express.Router();
const workflowController = require('../controllers/workflowController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);

// Approval routes (accessible by all roles)
router.get('/approvals/pending', workflowController.getPendingApprovals);
router.get('/approvals/history', workflowController.getApprovalHistory);
router.get('/approvals/:id', workflowController.getApprovalRequest);
router.put('/approvals/:id/act', workflowController.actOnApproval);

// Auto-process (admin/system)
router.post('/auto-process', authorize('super_admin', 'admin'), workflowController.autoProcess);

// Workflow CRUD (admin only)
router
  .route('/')
  .get(authorize('super_admin', 'admin'), workflowController.getWorkflows)
  .post(authorize('super_admin', 'admin'), workflowController.createWorkflow);

router
  .route('/:id')
  .get(authorize('super_admin', 'admin'), workflowController.getWorkflow)
  .put(authorize('super_admin', 'admin'), workflowController.updateWorkflow)
  .delete(authorize('super_admin', 'admin'), workflowController.deleteWorkflow);

// Create approval request (any authenticated user can initiate)
router.post('/:id/requests', workflowController.createApprovalRequest);

module.exports = router;
