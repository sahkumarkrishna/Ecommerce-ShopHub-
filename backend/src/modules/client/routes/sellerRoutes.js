const express = require('express');
const router = express.Router();
const sellerController = require('../controllers/sellerController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { sellerValidation } = require('../validators/sellerValidator');

router.use(protect);

router.get('/stats', sellerController.getSellerStats);
router.get('/', sellerController.getSellers);
router.get('/:id', sellerController.getSeller);
router.post('/', sellerValidation, validate, sellerController.createSeller);
router.put('/:id', sellerValidation, validate, sellerController.updateSeller);
router.delete('/:id', sellerController.deleteSeller);
router.put('/:id/verify', authorize('admin', 'super_admin'), sellerController.verifySeller);
router.put('/:id/approve-profile', authorize('admin', 'super_admin'), sellerController.approveSellerProfile);
router.put('/:id/reject-profile', authorize('admin', 'super_admin'), sellerController.rejectSellerProfile);

module.exports = router;
