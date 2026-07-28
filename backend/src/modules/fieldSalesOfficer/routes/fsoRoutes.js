const express = require('express');
const router = express.Router();
const fso = require('../controllers/fsoController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);
router.use(authorize('field_sales_officer'));

// Profile
router.get('/profile', async (req, res, next) => {
  const User = require('../../../models/User');
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  delete user.password;
  res.status(200).json({ success: true, data: user });
});

router.put('/profile', async (req, res, next) => {
  const User = require('../../../models/User');
  const allowedFields = ['name', 'phone', 'avatar', 'address'];
  const updates = {};
  allowedFields.forEach(field => { if (req.body[field] !== undefined) updates[field] = req.body[field]; });
  if (!Object.keys(updates).length) return res.status(400).json({ success: false, message: 'No valid fields' });
  const user = await User.update(req.user.id, updates);
  delete user.password;
  res.status(200).json({ success: true, data: user });
});

router.put('/location', async (req, res) => {
  const User = require('../../../models/User');
  const { longitude, latitude } = req.body;
  if (longitude === undefined || latitude === undefined) return res.status(400).json({ success: false, message: 'Coordinates required' });
  await User.update(req.user.id, { location: { type: 'Point', coordinates: [longitude, latitude] }, lastLocationUpdate: new Date() });
  res.status(200).json({ success: true, message: 'Location updated' });
});

// Dashboard
router.get('/dashboard', fso.getDashboard);

// Orders
router.get('/orders', fso.getOrders);
router.put('/orders/:id/status', fso.updateOrderStatus);

// Customers
router.get('/customers', fso.getCustomers);
router.get('/customers/:id', fso.getCustomer);

// Sellers/Clients
router.get('/sellers', fso.getSellers);

// Products
router.get('/products', fso.getProducts);

// Commissions
router.get('/commissions', fso.getCommissions);
router.get('/commissions/stats', fso.getCommissionStats);

// Tracking
router.get('/tracking', fso.getTracking);

// Reports
router.get('/report', fso.getReport);

// Returns / Exchanges / Refunds
router.get('/returns', fso.getReturns);
router.get('/exchanges', fso.getExchanges);
router.get('/refunds', fso.getRefunds);
router.get('/returns-stats', fso.getReturnsStats);

module.exports = router;
