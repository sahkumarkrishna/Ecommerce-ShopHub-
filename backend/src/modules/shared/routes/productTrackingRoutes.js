const express = require('express');
const router = express.Router();
const {
  createTrackingEvent,
  getTrackingEvents,
  getEntityTracking,
  trackByNumber,
  getFsoTracking,
  getCustomerOrderTracking,
  getTrackingStats,
  deleteTrackingEvent,
} = require('../controllers/productTrackingController');
const { protect, authorize } = require('../../../middleware/auth');

// Public - track by tracking number
router.get('/track/:trackingNumber', trackByNumber);

// Stats
router.get('/stats', protect, authorize('super_admin', 'admin', 'client'), getTrackingStats);

// Entity tracking
router.get('/entity/:entityType/:entityId', protect, getEntityTracking);

// Customer order tracking
router.get('/customer/orders/:orderId', protect, authorize('customer'), getCustomerOrderTracking);

// FSO tracking
router.get('/fso', protect, authorize('field_sales_officer'), getFsoTracking);

// Admin/Client - get all tracking events
router.get('/', protect, authorize('super_admin', 'admin', 'client'), getTrackingEvents);

// Create tracking event
router.post('/', protect, authorize('super_admin', 'admin', 'client', 'field_sales_officer'), createTrackingEvent);

// Delete (admin only)
router.delete('/:id', protect, authorize('super_admin', 'admin'), deleteTrackingEvent);

module.exports = router;
