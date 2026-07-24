const express = require('express');
const router = express.Router();
const visitController = require('../controllers/visitController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);
router.use(authorize('field_sales_officer'));

router.get('/stats', visitController.getVisitStats);
router.get('/', visitController.getVisits);
router.get('/:id', visitController.getVisit);
router.post('/', visitController.createVisit);
router.put('/:id', visitController.updateVisit);
router.delete('/:id', visitController.deleteVisit);

module.exports = router;
