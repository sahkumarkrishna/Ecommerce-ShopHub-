const express = require('express');
const router = express.Router();
const commissionController = require('../controllers/commissionController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { approveValidation, rejectValidation, payValidation, bulkApproveValidation, bulkPayValidation } = require('../validators/commissionValidator');

router.use(protect);

router.get('/', authorize('client', 'admin'), commissionController.getCommissions);
router.get('/stats', authorize('client', 'admin'), commissionController.getCommissionStats);

router.put('/bulk-approve', authorize('client', 'admin', 'super_admin'), bulkApproveValidation, validate, commissionController.bulkApproveCommissions);
router.put('/bulk-pay', authorize('client', 'admin', 'super_admin'), bulkPayValidation, validate, commissionController.bulkPayCommissions);

router.get('/:id', authorize('client', 'field_sales_officer', 'admin'), commissionController.getCommission);
router.put('/:id/approve', authorize('client', 'admin', 'super_admin'), approveValidation, validate, commissionController.approveCommission);
router.put('/:id/reject', authorize('client', 'admin', 'super_admin'), rejectValidation, validate, commissionController.rejectCommission);
router.put('/:id/pay', authorize('client', 'admin', 'super_admin'), payValidation, validate, commissionController.payCommission);

module.exports = router;
