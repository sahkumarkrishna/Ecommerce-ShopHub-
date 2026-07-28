const express = require('express');
const router = express.Router();
const returnPolicyController = require('../controllers/returnPolicyController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { returnPolicyValidation } = require('../validators/returnPolicyValidator');

router.use(protect);

router.get('/stats', returnPolicyController.getReturnPolicyStats);
router.get('/', returnPolicyController.getReturnPolicies);
router.get('/:id', returnPolicyController.getReturnPolicy);
router.get('/product/:productId', returnPolicyController.getPolicyByProduct);
router.post('/', returnPolicyValidation, validate, returnPolicyController.createReturnPolicy);
router.put('/:id', returnPolicyValidation, validate, returnPolicyController.updateReturnPolicy);
router.delete('/:id', returnPolicyController.deleteReturnPolicy);

module.exports = router;
