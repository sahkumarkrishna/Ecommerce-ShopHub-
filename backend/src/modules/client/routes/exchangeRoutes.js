const express = require('express');
const router = express.Router();
const exchangeController = require('../controllers/exchangeController');
const { protect, authorize } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { exchangeValidation } = require('../validators/exchangeValidator');

router.use(protect);

router.get('/stats', exchangeController.getExchangeStats);
router.get('/', exchangeController.getExchanges);
router.get('/:id', exchangeController.getExchange);
router.post('/', exchangeValidation, validate, exchangeController.createExchange);
router.put('/:id', exchangeValidation, validate, exchangeController.updateExchange);
router.delete('/:id', exchangeController.deleteExchange);
router.put('/:id/approve', authorize('admin', 'super_admin'), exchangeController.approveExchange);
router.put('/:id/ship', exchangeController.shipExchange);
router.put('/:id/deliver', exchangeController.deliverExchange);
router.put('/:id/cancel', authorize('admin', 'super_admin'), exchangeController.cancelExchange);

module.exports = router;
