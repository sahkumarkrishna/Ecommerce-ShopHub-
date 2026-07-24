const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);

// Stats and analytics (must be before /:id routes)
router.get('/stats', leadController.getLeadStats);
router.get('/funnel', leadController.getLeadFunnel);

// Distribution (admin only)
router.post('/distribute', authorize('super_admin', 'admin'), leadController.distributeLeads);

// FSO's own leads
router.get('/my', authorize('field_sales_officer'), leadController.getMyLeads);

// CRUD
router
  .route('/')
  .get(authorize('super_admin', 'admin'), leadController.getAllLeads)
  .post(leadController.createLead);

router
  .route('/:id')
  .get(leadController.getLead)
  .put(leadController.updateLeadStatus);

// Lead actions
router.put('/:id/score', leadController.scoreLead);
router.post('/:id/convert', leadController.convertLead);
router.post('/:id/notes', leadController.addLeadNote);

module.exports = router;
