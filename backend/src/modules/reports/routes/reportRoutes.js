const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect, authorize } = require('../../../middleware/auth');

// All report routes require authentication + admin
router.use(protect);
router.use(authorize('super_admin', 'admin'));

// Sales reports
router.get('/sales/by-product', reportController.salesByProduct);
router.get('/sales/by-company', reportController.salesByCompany);
router.get('/sales/by-officer', reportController.salesByOfficer);
router.get('/sales/by-state', reportController.salesByState);
router.get('/sales/funnel', reportController.salesFunnel);

// Revenue
router.get('/revenue/by-month', reportController.revenueByMonth);

// Commission
router.get('/commission/by-product', reportController.commissionByProduct);

// Profit
router.get('/profit', reportController.profitAnalysis);

// Customers
router.get('/customers/repeat', reportController.repeatCustomers);

// Products
router.get('/products/trends', reportController.productTrends);

// Targets
router.get('/target-vs-achievement', reportController.targetVsAchievement);

// Export
router.get('/export', reportController.exportReport);

// Dashboards
router.get('/dashboard', reportController.getDashboardSummary);
router.get('/dashboard/ai', reportController.getAIDashboard);

module.exports = router;
