const express = require('express');
const router = express.Router();
const refundController = require('../controllers/refundController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { refundValidation } = require('../validators/refundValidator');

router.use(protect);

router.get('/stats', refundController.getRefundStats);
router.get('/', refundController.getRefunds);
router.get('/:id', refundController.getRefund);
router.post('/', refundValidation, validate, refundController.createRefund);
router.put('/:id', refundValidation, validate, refundController.updateRefund);
router.delete('/:id', refundController.deleteRefund);
router.put('/:id/process', authorize('admin', 'super_admin'), refundController.processRefund);
router.put('/:id/cancel', authorize('admin', 'super_admin'), refundController.cancelRefund);

module.exports = router;
