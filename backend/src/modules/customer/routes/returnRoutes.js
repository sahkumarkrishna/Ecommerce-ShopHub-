const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../../middleware/auth');
const {
  createReturnRequest,
  getMyReturns,
  getReturnRequest,
  cancelReturnRequest,
  listReturns,
  getReturn,
  approveReturn,
  rejectReturn,
  receiveReturn,
  processRefund,
  completeReturn,
} = require('../controllers/returnController');

// Customer routes
router.post('/', protect, authorize('customer'), createReturnRequest);
router.get('/', protect, authorize('customer'), getMyReturns);
router.get('/:id', protect, authorize('customer'), getReturnRequest);
router.put('/:id/cancel', protect, authorize('customer'), cancelReturnRequest);

// Admin/Client management routes
const adminRouter = express.Router();
adminRouter.use(protect);
adminRouter.get('/', authorize('admin', 'super_admin', 'client', 'field_sales_officer'), listReturns);
adminRouter.get('/:id', authorize('admin', 'super_admin', 'client', 'field_sales_officer'), getReturn);
adminRouter.put('/:id/approve', authorize('admin', 'super_admin', 'client', 'field_sales_officer'), approveReturn);
adminRouter.put('/:id/reject', authorize('admin', 'super_admin', 'client', 'field_sales_officer'), rejectReturn);
adminRouter.put('/:id/receive', authorize('admin', 'super_admin', 'client', 'field_sales_officer'), receiveReturn);
adminRouter.put('/:id/process-refund', authorize('admin', 'super_admin'), processRefund);
adminRouter.put('/:id/complete', authorize('admin', 'super_admin', 'client', 'field_sales_officer'), completeReturn);

module.exports = { customerReturnRoutes: router, adminReturnRoutes: adminRouter };
