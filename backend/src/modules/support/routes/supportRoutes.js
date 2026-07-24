const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');
const { protect, authorize } = require('../../../middleware/auth');

router.use(protect);

// User routes
router.get('/tickets/my', supportController.getMyTickets);
router.post('/tickets', supportController.createTicket);
router.get('/tickets/:id', supportController.getTicketById);
router.post('/tickets/:id/messages', supportController.addMessage);
router.put('/tickets/:id/close', supportController.closeTicket);

// Admin routes
router.get('/tickets', authorize('admin', 'super_admin'), supportController.getAllTickets);
router.get('/stats', authorize('admin', 'super_admin'), supportController.getTicketStats);
router.put('/tickets/:id/assign', authorize('admin', 'super_admin'), supportController.assignTicket);
router.put('/tickets/:id/status', authorize('admin', 'super_admin'), supportController.updateStatus);
router.put('/tickets/:id/escalate', authorize('admin', 'super_admin'), supportController.escalateTicket);

module.exports = router;
