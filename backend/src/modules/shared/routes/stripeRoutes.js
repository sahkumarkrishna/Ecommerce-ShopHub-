const express = require('express');
const router = express.Router();
const { protect } = require('../../../middleware/auth');
const { confirmStripePayment, stripeWebhook } = require('../controllers/stripeController');

router.post('/stripe/webhook', stripeWebhook);

router.use(protect);
router.post('/stripe/confirm', confirmStripePayment);

module.exports = router;
