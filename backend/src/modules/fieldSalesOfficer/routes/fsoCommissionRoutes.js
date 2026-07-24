const express = require('express');
const router = express.Router();
const commissionController = require('../../client/controllers/commissionController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);
router.use(authorize('field_sales_officer'));

router.get('/dashboard', commissionController.getFsoDashboard);
router.get('/history', commissionController.getFsoHistory);
router.get('/performance', commissionController.getFsoPerformance);
router.get('/:id', commissionController.getCommission);

module.exports = router;
