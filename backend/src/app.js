const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const path = require('path');

const { connectDB } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const seedSuperAdmin = require('./config/seedAdmin');

// Module imports
const { authRoutes, notificationRoutes, chatRoutes, stripeRoutes, uploadRoutes, addressRoutes, publicRoutes, categoryRoutes, reviewRoutes, productTrackingRoutes } = require('./modules/shared');
const { customerAuthRoutes, customerRoutes: customerServiceRoutes } = require('./modules/customer');
const { customerReturnRoutes, adminReturnRoutes } = require('./modules/customer/routes/returnRoutes');
const { productRoutes, orderRoutes, customerRoutes, commissionRoutes, cartRoutes, paymentRoutes: clientPaymentRoutes, paymentDataRoutes, ordersDataRoutes, sellerRoutes, refundRoutes, returnPolicyRoutes, exchangeRoutes } = require('./modules/client');
const { adminRoutes } = require('./modules/superAdmin');
const { fsoRoutes } = require('./modules/fieldSalesOfficer');

const { gamificationRoutes } = require('./modules/gamification');
const { reportRoutes } = require('./modules/reports');
const { incentiveRoutes } = require('./modules/incentive');
const { referralRoutes } = require('./modules/referral');
const { supportRoutes } = require('./modules/support');
const { complianceRoutes } = require('./modules/compliance');
const { organizationRoutes } = require('./modules/organization');
const { walletRoutes } = require('./modules/wallet');
const { campaignRoutes } = require('./modules/campaign');
const { cmsRoutes } = require('./modules/cms');
const { workflowRoutes } = require('./modules/workflow');
const { leadRoutes } = require('./modules/lead');

// Connect to database
connectDB().then(() => seedSuperAdmin());

const app = express();

// Stripe webhook must be registered BEFORE body parser
app.use('/api/v1/webhooks', express.raw({ type: 'application/json' }), stripeRoutes);

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser
app.use(cookieParser());

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

app.use(xss());
app.use(hpp());

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { success: false, message: 'Too many requests from this IP, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many authentication attempts, please try again later' },
});
app.use('/api/v1/auth', authLimiter);

// Static folder
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ============================================================
// ROUTES
// ============================================================

// Customer auth (must be BEFORE shared auth to avoid protect middleware intercepting)
app.use('/api/v1/auth/customer', customerAuthRoutes);

// Auth
app.use('/api/v1/auth', authRoutes);

// Customer self-service (profile, orders, wishlist, addresses, returns)
app.use('/api/v1/customer', customerServiceRoutes);
app.use('/api/v1/customer/returns', customerReturnRoutes);

// Public (no auth)
app.use('/api/v1/public', publicRoutes);

// Client module (products, orders, customers, commissions, cart, payments)
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/commissions', commissionRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/payments', clientPaymentRoutes);
app.use('/api/v1/payment-data', paymentDataRoutes);
app.use('/api/v1/orders-data', ordersDataRoutes);
app.use('/api/v1/sellers', sellerRoutes);
app.use('/api/v1/refunds', refundRoutes);
app.use('/api/v1/return-policies', returnPolicyRoutes);
app.use('/api/v1/exchanges', exchangeRoutes);

// Admin
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/returns', adminReturnRoutes);

// FSO module
app.use('/api/v1/fso', fsoRoutes);

// Incentives & Referrals
app.use('/api/v1/incentives', incentiveRoutes);
app.use('/api/v1/referrals', referralRoutes);

// Support & Compliance
app.use('/api/v1/support', supportRoutes);
app.use('/api/v1/compliance', complianceRoutes);

// Shared
app.use('/api/v1/chats', chatRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/tracking', productTrackingRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/addresses', addressRoutes);

// Gamification
app.use('/api/v1/gamification', gamificationRoutes);

// Reports
app.use('/api/v1/reports', reportRoutes);

// Organization structure
app.use('/api/v1/organization', organizationRoutes);

// Wallet system
app.use('/api/v1/wallet', walletRoutes);

// Campaigns
app.use('/api/v1/campaigns', campaignRoutes);

// CMS
app.use('/api/v1/cms', cmsRoutes);

// Workflows
app.use('/api/v1/workflows', workflowRoutes);

// Leads
app.use('/api/v1/leads', leadRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Error handler (must be last)
app.use(errorHandler);

module.exports = app;
