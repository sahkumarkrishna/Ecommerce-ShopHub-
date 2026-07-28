# ShopHub - Full Stack Code Roadmap

> Complete architecture, API, database, frontend, and feature map for the Sales Management System.

---

## Table of Contents

### Backend
1. [Tech Stack](#tech-stack)
2. [Backend Project Structure](#backend-project-structure)
3. [Environment Config](#environment-config)
4. [Database Tables (46)](#database-tables)
5. [Authentication & Authorization](#authentication--authorization)
6. [API Endpoints (100+)](#api-endpoints)
7. [Backend Modules Breakdown](#backend-modules-breakdown)
8. [Real-Time Chat (Socket.io)](#real-time-chat)
9. [Payment Integration](#payment-integration)
10. [File Upload](#file-upload)
11. [Email & SMS](#email--sms)
12. [Security](#security)
13. [Middleware Stack](#middleware-stack)

### Frontend
14. [Frontend Tech Stack](#frontend-tech-stack)
15. [Frontend Project Structure](#frontend-project-structure)
16. [Frontend Architecture](#frontend-architecture)
17. [Role-Based Routing](#role-based-routing)
18. [Frontend State Management](#frontend-state-management)
19. [Frontend Pages & Components](#frontend-pages--components)
20. [Frontend API Layer](#frontend-api-layer)
21. [Frontend Integration Notes](#frontend-integration-notes)

---

## Tech Stack

### Backend

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js + Express 4.18 |
| Database | MySQL 8 + mysql2/promise (connection pool) |
| Auth | JWT (30-day tokens, cookie + header) |
| Real-time | Socket.io 4.8 |
| Payments | Razorpay + Stripe |
| File Storage | Cloudinary (with local fallback) |
| SMS | Twilio |
| Email | Nodemailer (Gmail SMTP) |
| Security | Helmet, XSS-Clean, HPP, Rate-Limiting, CORS |
| Validation | Express-Validator + Zod |
| File Upload | Multer (10MB limit) |
| QR Codes | qrcode |

### Frontend

| Layer | Technology |
|-------|-----------|
| Framework | React 19.2 + TypeScript 6 |
| Build Tool | Vite 8.1 |
| Styling | Tailwind CSS 4.3 |
| UI Library | shadcn/ui (base-nova style) |
| Routing | React Router DOM 7.18 |
| Validation | Zod 4.4 |
| Real-time | Socket.io-client 4.8 |
| Icons | Lucide React + React Icons |
| Font | Geist Variable |

---

## Backend Project Structure

```
backend/
├── .env                            # Environment variables (gitignored)
├── .env.example                    # Template for env vars
├── .gitignore
├── package.json
├── package-lock.json
├── uploads/                        # Local file storage fallback
│   ├── .gitkeep
│   ├── avatars/                    # User avatar uploads
│   └── products/                   # Product image uploads
└── src/
    ├── app.js                      # Express app + all middleware + 43 route mounts
    ├── server.js                   # HTTP server + Socket.io init + graceful shutdown
    ├── config/
    │   ├── db.js                   # MySQL connection pool + auto-create 46 tables
    │   ├── env.js                  # Environment variable loader
    │   └── seedAdmin.js            # Auto-seed super_admin on startup
    ├── middleware/
    │   ├── auth.js                 # protect, authorize, optionalAuth, ownerOrAdmin, clientOwnsResource, fsoOwnsResource
    │   ├── errorHandler.js         # Global error handler (CastError, duplicate, JWT, Multer)
    │   ├── upload.js               # Multer config (images, PDFs, docs)
    │   ├── validate.js             # Express-validator wrapper + Indian validators (GST, PAN, PIN, Phone)
    │   └── validateZod.js          # Zod schema validation middleware
    ├── models/                     # 46 MySQL model files (auto-created tables)
    │   ├── base.js                 # Base model utilities
    │   ├── User.js                 # Auth & profile (5 roles)
    │   ├── Customer.js             # B2B/CRM customer
    │   ├── Product.js              # Product catalog
    │   ├── Category.js             # Hierarchical categories
    │   ├── Cart.js                 # Shopping cart + wishlist
    │   ├── Order.js                # Orders with status flow
    │   ├── Payment.js              # Payment tracking
    │   ├── Commission.js           # FSO commission tracking
    │   ├── Review.js               # Product reviews
    │   ├── Notification.js         # Push notifications
    │   ├── Chat.js                 # Real-time chat
    │   ├── Visit.js                # FSO field visits
    │   ├── ProductTracking.js      # Audit log
    │   ├── ReturnRequest.js        # Return/refund requests
    │   ├── PlatformSettings.js     # Singleton platform config
    │   ├── Refund.js               # Refund management
    │   ├── ReturnPolicy.js         # Return policy rules
    │   ├── Exchange.js             # Product exchanges
    │   ├── Seller.js               # Seller management
    │   ├── PaymentData.js          # Payment data storage
    │   ├── OrdersData.js           # Orders data storage
    │   ├── Campaign.js             # Marketing campaigns
    │   ├── Lead.js                 # Sales leads
    │   ├── Workflow.js             # Automation workflows
    │   ├── SupportTicket.js        # Support tickets
    │   ├── CMSPage.js              # CMS content pages
    │   ├── Wallet.js               # User wallets
    │   ├── WalletTransaction.js    # Wallet transactions
    │   ├── WithdrawalRequest.js    # Withdrawal requests
    │   ├── IncentiveRule.js        # Incentive rules
    │   ├── IncentivePayout.js      # Incentive payouts
    │   ├── Referral.js             # Referral tracking
    │   ├── AuditLog.js             # System audit logs
    │   ├── ApprovalRequest.js      # Workflow approvals
    │   ├── Verification.js         # KYC/OTP verification
    │   ├── Badge.js                # Gamification badges
    │   ├── Achievement.js          # User achievements
    │   ├── Leaderboard.js          # Leaderboard rankings
    │   ├── Mission.js              # Gamification missions
    │   ├── UserMission.js          # User mission progress
    │   ├── Streak.js               # Daily streak tracking
    │   ├── BusinessUnit.js         # Organization business units
    │   ├── RegionalOffice.js       # Regional offices
    │   ├── Branch.js               # Branch offices
    │   └── Territory.js            # Sales territories
    ├── modules/
    │   ├── shared/                 # 10 controllers, 10 routes, 3 validators
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   ├── authController.js
    │   │   │   ├── chatController.js
    │   │   │   ├── notificationController.js
    │   │   │   ├── categoryController.js
    │   │   │   ├── reviewController.js
    │   │   │   ├── uploadController.js
    │   │   │   ├── stripeController.js
    │   │   │   ├── addressController.js
    │   │   │   ├── publicController.js
    │   │   │   └── productTrackingController.js
    │   │   ├── routes/
    │   │   │   ├── authRoutes.js
    │   │   │   ├── chatRoutes.js
    │   │   │   ├── notificationRoutes.js
    │   │   │   ├── categoryRoutes.js
    │   │   │   ├── reviewRoutes.js
    │   │   │   ├── uploadRoutes.js
    │   │   │   ├── stripeRoutes.js
    │   │   │   ├── addressRoutes.js
    │   │   │   ├── publicRoutes.js
    │   │   │   └── productTrackingRoutes.js
    │   │   └── validators/
    │   │       ├── authValidator.js
    │   │       ├── chatValidator.js
    │   │       └── reviewValidator.js
    │   ├── client/                 # 12 controllers, 11 routes, 12 validators
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   ├── productController.js
    │   │   │   ├── orderController.js
    │   │   │   ├── customerController.js
    │   │   │   ├── commissionController.js
    │   │   │   ├── cartController.js
    │   │   │   ├── paymentController.js
    │   │   │   ├── paymentDataController.js
    │   │   │   ├── ordersDataController.js
    │   │   │   ├── sellerController.js
    │   │   │   ├── refundController.js
    │   │   │   ├── returnPolicyController.js
    │   │   │   └── exchangeController.js
    │   │   ├── routes/
    │   │   │   ├── productRoutes.js
    │   │   │   ├── orderRoutes.js
    │   │   │   ├── customerRoutes.js
    │   │   │   ├── commissionRoutes.js
    │   │   │   ├── cartRoutes.js
    │   │   │   ├── paymentRoutes.js
    │   │   │   ├── paymentDataRoutes.js
    │   │   │   ├── ordersDataRoutes.js
    │   │   │   ├── sellerRoutes.js
    │   │   │   ├── refundRoutes.js
    │   │   │   ├── returnPolicyRoutes.js
    │   │   │   └── exchangeRoutes.js
    │   │   └── validators/
    │   │       ├── productValidator.js
    │   │       ├── orderValidator.js
    │   │       ├── customerValidator.js
    │   │       ├── commissionValidator.js
    │   │       ├── cartValidator.js
    │   │       ├── paymentValidator.js
    │   │       ├── paymentDataValidator.js
    │   │       ├── ordersDataValidator.js
    │   │       ├── sellerValidator.js
    │   │       ├── refundValidator.js
    │   │       ├── returnPolicyValidator.js
    │   │       └── exchangeValidator.js
    │   ├── customer/               # 3 controllers, 3 routes, 2 validators
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   ├── customerAuthController.js
    │   │   │   ├── customerController.js
    │   │   │   └── returnController.js
    │   │   ├── routes/
    │   │   │   ├── customerAuthRoutes.js
    │   │   │   ├── customerRoutes.js
    │   │   │   └── returnRoutes.js
    │   │   └── validators/
    │   │       ├── customerAuthValidator.js
    │   │       └── customerValidator.js
    │   ├── fieldSalesOfficer/      # 2 controllers, 5 routes
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   ├── fsoController.js
    │   │   │   └── visitController.js
    │   │   └── routes/
    │   │       ├── fsoOrderRoutes.js
    │   │       ├── fsoCustomerRoutes.js
    │   │       ├── fsoCommissionRoutes.js
    │   │       ├── fsoProductRoutes.js
    │   │       └── fsoVisitRoutes.js
    │   ├── superAdmin/             # 1 controller, 1 route, 1 validator
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── adminController.js
    │   │   ├── routes/
    │   │   │   └── adminRoutes.js
    │   │   └── validators/
    │   │       └── adminValidator.js
    │   ├── gamification/           # Badge, achievement, leaderboard, missions
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── gamificationController.js
    │   │   └── routes/
    │   │       └── gamificationRoutes.js
    │   ├── reports/                # Sales reports & analytics
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── reportController.js
    │   │   └── routes/
    │   │       └── reportRoutes.js
    │   ├── wallet/                 # Wallet, transactions, withdrawals
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── walletController.js
    │   │   └── routes/
    │   │       └── walletRoutes.js
    │   ├── campaign/               # Marketing campaigns
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── campaignController.js
    │   │   └── routes/
    │   │       └── campaignRoutes.js
    │   ├── compliance/             # Compliance & audit
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── complianceController.js
    │   │   └── routes/
    │   │       └── complianceRoutes.js
    │   ├── referral/               # Referral system
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── referralController.js
    │   │   └── routes/
    │   │       └── referralRoutes.js
    │   ├── cms/                    # Content management
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── cmsController.js
    │   │   └── routes/
    │   │       └── cmsRoutes.js
    │   ├── lead/                   # Lead management
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── leadController.js
    │   │   └── routes/
    │   │       └── leadRoutes.js
    │   ├── support/                # Support tickets
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── supportController.js
    │   │   └── routes/
    │   │       └── supportRoutes.js
    │   ├── organization/           # Org structure (business units, offices, branches, territories)
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── organizationController.js
    │   │   └── routes/
    │   │       └── organizationRoutes.js
    │   ├── incentive/              # Incentive rules & payouts
    │   │   ├── index.js
    │   │   ├── controllers/
    │   │   │   └── incentiveController.js
    │   │   └── routes/
    │   │       └── incentiveRoutes.js
    │   └── workflow/               # Automation workflows
    │       ├── index.js
    │       ├── controllers/
    │       │   └── workflowController.js
    │       └── routes/
    │           └── workflowRoutes.js
    ├── sockets/
    │   └── chatSocket.js           # WebSocket handlers (join, message, typing, read receipts, online users)
    ├── validations/
    │   ├── userSchemas.js          # Zod schemas for user data
    │   └── customerSchemas.js      # Zod schemas for customer data
    └── utils/
        ├── asyncHandler.js         # Async error wrapper
        ├── emailService.js         # Nodemailer transport + email templates
        ├── emailDomains.js         # Email domain validation
        ├── errorResponse.js        # Custom Error class with statusCode
        ├── paymentService.js       # Razorpay + Stripe SDK wrappers
        └── uploadService.js        # Cloudinary upload/delete with local fallback
```

---

## Environment Config

### Backend `.env`

| Variable | Purpose | Default |
|----------|---------|---------|
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment | development |
| `DB_HOST` | MySQL host | localhost |
| `DB_PORT` | MySQL port | 3306 |
| `DB_USER` | MySQL user | root |
| `DB_PASSWORD` | MySQL password | (must set) |
| `DB_NAME` | MySQL database | sales_management |
| `JWT_SECRET` | Token signing key | (must set) |
| `JWT_EXPIRE` | Token expiry | 30d |
| `JWT_COOKIE_EXPIRE` | Cookie expiry (days) | 30 |
| `CLIENT_URL` | Frontend URL (CORS) | http://localhost:5173 |
| `FRONTEND_URL` | Frontend URL (alt) | http://localhost:5173 |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud | (optional, falls back to local) |
| `CLOUDINARY_API_KEY` | Cloudinary key | (optional) |
| `CLOUDINARY_API_SECRET` | Cloudinary secret | (optional) |
| `TWILIO_ACCOUNT_SID` | Twilio account | (optional) |
| `TWILIO_AUTH_TOKEN` | Twilio auth | (optional) |
| `TWILIO_PHONE_NUMBER` | Twilio phone | (optional) |
| `EMAIL_HOST` | SMTP host | (optional) |
| `EMAIL_PORT` | SMTP port | (optional) |
| `EMAIL_SECURE` | SMTP secure | (optional) |
| `EMAIL_USER` | SMTP user | (optional) |
| `EMAIL_PASS` | SMTP pass | (optional) |
| `EMAIL_FROM` | Sender email | (optional) |
| `RAZORPAY_KEY_ID` | Razorpay key | (optional) |
| `RAZORPAY_KEY_SECRET` | Razorpay secret | (optional) |
| `STRIPE_SECRET_KEY` | Stripe secret | (optional) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable | (optional) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook | (optional) |
| `SUPER_ADMIN_EMAIL` | Auto-seeded admin | (optional) |
| `SUPER_ADMIN_PASSWORD` | Auto-seeded admin | (optional) |

---

## Database Tables

> 46 MySQL tables auto-created on startup via `db.js`. Tables use InnoDB with proper foreign keys, indexes, and fulltext search.

### Core Tables (15)

| # | Table | Purpose |
|---|-------|---------|
| 1 | `users` | Auth & profile (5 roles: customer/client/field_sales_officer/admin/super_admin) |
| 2 | `customers` | B2B/CRM customers (type, tier, credit, status, source) |
| 3 | `customer_addresses` | Customer address book |
| 4 | `customer_notes` | Internal customer notes |
| 5 | `categories` | Hierarchical product categories (self-referencing parent) |
| 6 | `products` | Product catalog (variants, images, SEO, tax, approval) |
| 7 | `product_color_variants` | Color variant definitions |
| 8 | `product_variant_images` | Color variant images |
| 9 | `product_variant_sizes` | Size variants per color |
| 10 | `orders` | Orders with status flow + pricing breakdown |
| 11 | `order_items` | Line items per order |
| 12 | `payments` | Payment records (Razorpay/Stripe/manual) |
| 13 | `commissions` | FSO commission tracking |
| 14 | `reviews` | Product reviews with ratings |
| 15 | `carts` + `cart_items` + `wishlist_items` | Shopping cart + wishlist |

### Chat & Notifications (4)

| # | Table | Purpose |
|---|-------|---------|
| 16 | `chats` | Chat rooms (direct/group/support/order/customer) |
| 17 | `chat_participants` | Chat membership + unread counts |
| 18 | `chat_messages` | Message content + attachments |
| 19 | `chat_message_readBy` | Read receipts |

### Orders & Returns (4)

| # | Table | Purpose |
|---|-------|---------|
| 20 | `notifications` | 23 notification types |
| 21 | `return_requests` | Return/refund/exchange requests |
| 22 | `return_items` | Items in return request |
| 23 | `product_tracking` | Audit log (27 event types) |

### Commerce & Finance (5)

| # | Table | Purpose |
|---|-------|---------|
| 24 | `wallets` | User wallets (commission/bonus/cashback/referral) |
| 25 | `wallet_transactions` | Wallet transaction history |
| 26 | `withdrawal_requests` | Payout withdrawal requests |
| 27 | `campaigns` | Marketing campaigns |
| 28 | `referrals` | Referral tracking |

### Gamification (5)

| # | Table | Purpose |
|---|-------|---------|
| 29 | `incentive_rules` | Incentive rule definitions |
| 30 | `incentive_payouts` | Incentive payout records |
| 31 | `badges` | Achievement badge definitions |
| 32 | `achievements` | User earned badges |
| 33 | `leaderboards` | Period-based rankings |

### Gamification Extended (3)

| # | Table | Purpose |
|---|-------|---------|
| 34 | `missions` | Gamification missions |
| 35 | `user_missions` | User mission progress |
| 36 | `streaks` | Daily activity streaks |

### Organization & Territory (4)

| # | Table | Purpose |
|---|-------|---------|
| 37 | `business_units` | Organization business units |
| 38 | `regional_offices` | Regional office locations |
| 39 | `branches` | Branch offices |
| 40 | `territories` | Sales territories |

### Operations & Compliance (5)

| # | Table | Purpose |
|---|-------|---------|
| 41 | `workflows` | Automation workflow definitions |
| 42 | `approval_requests` | Workflow approval tracking |
| 43 | `support_tickets` | Support ticket system |
| 44 | `support_ticket_messages` | Ticket conversation threads |
| 45 | `audit_logs` | System audit trail |

### Platform (2)

| # | Table | Purpose |
|---|-------|---------|
| 46 | `platform_settings` | Singleton platform configuration |
| - | `verifications` | KYC/OTP verification records |
| - | `cms_pages` | CMS content pages |

---

## Authentication & Authorization

### Middleware Functions
| Function | Purpose |
|----------|---------|
| `protect` | Require JWT token (cookie or Bearer header) |
| `authorize(...roles)` | Restrict to specific roles |
| `optionalAuth` | Attach user if token present, continue if not |
| `ownerOrAdmin(field)` | Resource owner or admin |
| `clientOwnsResource(field)` | Client who owns the resource or admin |
| `fsoOwnsResource(field)` | Assigned FSO or admin |

### Roles Hierarchy
```
super_admin > admin > client > field_sales_officer > customer
```

### Auth Flow
1. Register -> auto-hashed password (bcryptjs, 10 rounds)
2. Login -> JWT token (30 days) set in cookie + response
3. Protect middleware -> verifies token, attaches `req.user`
4. Role check -> `authorize()` middleware

---

## API Endpoints

### Base URL: `/api/v1`

---

### Auth (Shared) - `/api/v1/auth`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Register (client/FSO) |
| POST | `/login` | Public | Email + password login |
| GET | `/me` | Protected | Get current user |
| POST | `/logout` | Protected | Logout |
| PUT | `/updatedetails` | Protected | Update profile |
| PUT | `/updatepassword` | Protected | Change password |
| PUT | `/location` | Protected | Update GPS location |
| GET | `/notification-preferences` | Protected | Get prefs |
| PUT | `/notification-preferences` | Protected | Update prefs |

### Customer Auth - `/api/v1/auth/customer`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Customer registration |
| POST | `/login` | Public | Customer login |

### Customer Self-Service - `/api/v1/customer`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/profile` | Customer | Get profile |
| PUT | `/profile` | Customer | Update profile |
| GET | `/orders` | Customer | My orders |
| GET | `/orders/:id` | Customer | Order detail |
| POST | `/orders` | Customer | Create order |
| PUT | `/orders/:id/cancel` | Customer | Cancel order |
| GET | `/wishlist` | Customer | My wishlist |
| POST | `/wishlist` | Customer | Add to wishlist |
| DELETE | `/wishlist/:productId` | Customer | Remove from wishlist |
| GET | `/addresses` | Customer | My addresses |
| POST | `/addresses` | Customer | Add address |
| PUT | `/addresses/:id` | Customer | Update address |
| DELETE | `/addresses/:id` | Customer | Delete address |
| GET | `/notifications` | Customer | My notifications |
| PUT | `/notifications/:id/read` | Customer | Mark read |

### Customer Returns - `/api/v1/customer/returns`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Customer | Create return request |
| GET | `/` | Customer | My returns |
| GET | `/:id` | Customer | Return detail |
| PUT | `/:id/cancel` | Customer | Cancel return |

### Admin Returns - `/api/v1/returns`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Admin/Client | List all returns |
| GET | `/:id` | Admin/Client | Return detail |
| PUT | `/:id/approve` | Admin/Client | Approve return |
| PUT | `/:id/reject` | Admin/Client | Reject return |
| PUT | `/:id/receive` | Admin/Client | Mark received |
| PUT | `/:id/process-refund` | Admin | Process refund |
| PUT | `/:id/complete` | Admin/Client | Complete return |

---

### Client Module

#### Products - `/api/v1/products`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Client/Admin | List products |
| GET | `/stats` | Client/Admin | Product statistics |
| GET | `/categories` | Client/Admin | Product categories |
| GET | `/low-stock` | Client/Admin | Low stock alerts |
| GET | `/search` | Client/FSO/Admin | Search products |
| GET | `/catalog/:id` | Client/FSO/Admin | Catalog view |
| GET | `/:id` | Client/Admin | Product detail |
| POST | `/` | Client/Admin | Create product |
| PUT | `/bulk` | Client/Admin | Bulk update |
| PUT | `/:id` | Client/Admin | Update product |
| DELETE | `/:id` | Client/Admin | Delete product |
| PUT | `/:id/stock` | Client/Admin | Update stock |

#### Orders - `/api/v1/orders`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Client/Admin | List orders |
| GET | `/stats` | Client/Admin | Order statistics |
| GET | `/:id` | Client/FSO/Admin | Order detail |
| POST | `/` | Client/Admin | Create order |
| PUT | `/:id` | Client/Admin | Update order |
| PUT | `/:id/status` | Client/Admin | Update status |
| PUT | `/:id/cancel` | Client/Admin | Cancel order |

#### Customers (CRM) - `/api/v1/customers`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Client/Admin | List customers |
| GET | `/stats` | Client/Admin | Customer statistics |
| GET | `/:id` | Client/Admin | Customer detail |
| GET | `/:id/orders` | Client/Admin | Customer orders |
| POST | `/` | Client/Admin | Create customer |
| PUT | `/:id` | Client/Admin | Update customer |
| DELETE | `/:id` | Client/Admin | Delete customer |
| PUT | `/:id/assign-fso` | Client/Admin | Assign FSO |
| PUT | `/:id/contact` | Client/Admin | Update contact |
| POST | `/:id/addresses` | Client/Admin | Add address |
| PUT | `/:id/addresses/:addrId` | Client/Admin | Update address |
| DELETE | `/:id/addresses/:addrId` | Client/Admin | Delete address |
| POST | `/:id/notes` | Client/Admin | Add note |

#### Commissions - `/api/v1/commissions`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Client/Admin | List commissions |
| GET | `/stats` | Client/Admin | Commission stats |
| PUT | `/bulk-approve` | Client/Admin | Bulk approve |
| PUT | `/bulk-pay` | Client/Admin | Bulk pay |
| GET | `/:id` | Client/FSO/Admin | Commission detail |
| PUT | `/:id/approve` | Client/Admin | Approve |
| PUT | `/:id/reject` | Client/Admin | Reject |
| PUT | `/:id/pay` | Client/Admin | Mark paid |

#### Cart & Wishlist - `/api/v1/cart`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Protected | Get cart |
| POST | `/items` | Protected | Add to cart |
| PUT | `/items/:itemId` | Protected | Update quantity |
| DELETE | `/items/:itemId` | Protected | Remove item |
| DELETE | `/` | Protected | Clear cart |
| GET | `/wishlist` | Protected | Get wishlist |
| POST | `/wishlist` | Protected | Add to wishlist |
| DELETE | `/wishlist/:productId` | Protected | Remove from wishlist |

#### Payments - `/api/v1/payments`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/my` | Protected | My payments |
| GET | `/order/:orderId` | Protected | Order payments |
| POST | `/razorpay/create-order` | Protected | Create Razorpay order |
| POST | `/razorpay/verify` | Protected | Verify Razorpay payment |
| POST | `/stripe/create-intent` | Protected | Create Stripe intent |
| POST | `/manual` | Protected | Record manual payment |
| PUT | `/:id/refund` | Admin | Refund payment |

---

### FSO Module - `/api/v1/fso`

#### FSO Orders
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/my-orders` | FSO | My orders |
| POST | `/` | FSO | Create order |
| GET | `/:id` | FSO | Order detail |
| PUT | `/:id/status` | FSO | Update status |

#### FSO Customers
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/my-customers` | FSO | My customers |
| POST | `/` | FSO | Create customer |
| GET | `/:id` | FSO | Customer detail |
| GET | `/:id/orders` | FSO | Customer orders |
| PUT | `/:id/contact` | FSO | Update contact |
| POST | `/:id/addresses` | FSO | Add address |
| PUT | `/:id/addresses/:addrId` | FSO | Update address |
| DELETE | `/:id/addresses/:addrId` | FSO | Delete address |
| POST | `/:id/notes` | FSO | Add note |

#### FSO Commissions
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/dashboard` | FSO | Commission dashboard |
| GET | `/history` | FSO | Commission history |
| GET | `/performance` | FSO | Performance metrics |
| GET | `/:id` | FSO | Commission detail |

#### FSO Products & Cart
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/profile` | FSO | Get profile |
| PUT | `/profile` | FSO | Update profile |
| PUT | `/location` | FSO | Update location |
| GET | `/products/search` | FSO | Search catalog |
| GET | `/products` | FSO | Browse products |
| GET | `/products/:id` | FSO | Product detail |
| GET | `/cart` | FSO | My cart |
| POST | `/cart` | FSO | Add to cart |
| PUT | `/cart/:itemId` | FSO | Update cart |
| DELETE | `/cart/:itemId` | FSO | Remove from cart |
| DELETE | `/cart` | FSO | Clear cart |
| GET | `/wishlist` | FSO | My wishlist |
| POST | `/wishlist` | FSO | Add to wishlist |
| DELETE | `/wishlist/:productId` | FSO | Remove from wishlist |

#### FSO Visits
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/stats` | FSO | Visit statistics |
| GET | `/` | FSO | List visits |
| GET | `/:id` | FSO | Visit detail |
| POST | `/` | FSO | Log visit |
| PUT | `/:id` | FSO | Update visit |
| DELETE | `/:id` | FSO | Delete visit |

---

### Admin Module - `/api/v1/admin`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/dashboard` | Admin | Dashboard stats |
| GET | `/reports` | Admin | Generate reports |
| GET | `/users` | Admin | List users |
| POST | `/users` | Admin | Create user |
| GET | `/users/:id` | Admin | User detail |
| PUT | `/users/:id` | Admin | Update user |
| DELETE | `/users/:id` | Admin | Delete user |
| GET | `/products` | Admin | All products |
| PUT | `/products/:id/status` | Admin | Approve/reject product |
| POST | `/products/update-counts` | Super Admin | Recalculate counts |
| GET | `/orders` | Admin | All orders |
| GET | `/payments` | Admin | All payments |
| GET | `/commissions/stats` | Admin | Commission stats |
| GET | `/commissions` | Admin | All commissions |
| GET | `/commissions/:id` | Admin | Commission detail |
| PUT | `/commissions/:id/approve` | Admin | Approve commission |
| PUT | `/commissions/:id/reject` | Admin | Reject commission |
| PUT | `/commissions/:id/pay` | Admin | Pay commission |
| GET | `/customers` | Admin | All customers |
| GET | `/customers/:id` | Admin | Customer detail |
| DELETE | `/customers/:id` | Admin | Delete customer |
| GET | `/notifications` | Admin | All notifications |
| POST | `/notifications` | Admin | Send notification |
| GET | `/settings` | Admin | Platform settings |
| PUT | `/settings` | Admin | Update settings |
| GET | `/sellers` | Admin | All sellers |
| PUT | `/sellers/:id/approve-profile` | Admin | Approve seller |
| PUT | `/sellers/:id/reject-profile` | Admin | Reject seller |

---

### Shared Module

#### Public Routes - `/api/v1/public`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/products/search` | Public | Search products |
| GET | `/products` | Public | Browse products |
| GET | `/products/:id` | Public | Product detail |
| GET | `/categories` | Public | Browse categories |

#### Categories - `/api/v1/categories`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/tree` | Public | Category tree |
| GET | `/` | Public | List categories |
| GET | `/:idOrSlug` | Public | Category detail |
| POST | `/` | Admin | Create category |
| PUT | `/:id` | Admin | Update category |
| DELETE | `/:id` | Admin | Delete category |

#### Reviews - `/api/v1/reviews`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/product/:productId` | Public | Product reviews |
| GET | `/my` | Protected | My reviews |
| POST | `/` | Protected | Create review |
| PUT | `/:id` | Protected | Update review |
| DELETE | `/:id` | Protected | Delete review |
| PUT | `/:id/helpful` | Protected | Mark helpful |
| POST | `/:id/reply` | Admin/Client | Reply to review |

#### Chat - `/api/v1/chats`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Protected | List chats |
| GET | `/unread-count` | Protected | Unread count |
| POST | `/direct` | Protected | Create direct chat |
| POST | `/group` | Client/Admin | Create group chat |
| POST | `/support` | Protected | Create support chat |
| GET | `/:id` | Protected | Chat detail |
| PUT | `/:id` | Protected | Update chat |
| PUT | `/:id/close` | Protected | Close chat |
| PUT | `/:id/reopen` | Protected | Reopen chat |
| DELETE | `/:id` | Protected | Delete chat |
| POST | `/:id/messages` | Protected | Send message |
| PUT | `/:id/read` | Protected | Mark read |
| GET | `/:id/search` | Protected | Search messages |
| POST | `/:id/participants` | Protected | Add participants |
| DELETE | `/:id/participants/:pid` | Protected | Remove participant |

#### Notifications - `/api/v1/notifications`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Protected | List notifications |
| GET | `/unread-count` | Protected | Unread count |
| PUT | `/read-all` | Protected | Mark all read |
| PUT | `/:id/read` | Protected | Mark read |
| DELETE | `/read` | Protected | Delete all read |
| DELETE | `/:id` | Protected | Delete one |

#### Upload - `/api/v1/upload`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/avatar` | Protected | Upload avatar |
| POST | `/products/:id` | Client/Admin | Upload product images (max 4) |
| POST | `/products/:id/color` | Client/Admin | Upload color variant images |
| DELETE | `/products/:id/:index` | Client/Admin | Delete product image |
| DELETE | `/products/:id/color/:name/:index` | Client/Admin | Delete color variant image |

#### Addresses - `/api/v1/addresses`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Protected | Get addresses |
| PUT | `/` | Protected | Update addresses |

#### Stripe - `/api/v1/webhooks`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/stripe/webhook` | Webhook | Stripe webhook handler |
| POST | `/stripe/confirm` | Protected | Confirm payment |

#### Product Tracking - `/api/v1/tracking`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/track/:trackingNumber` | Public | Track by number |
| GET | `/stats` | Admin/Client | Tracking stats |
| GET | `/entity/:type/:id` | Protected | Entity tracking |
| GET | `/customer/orders/:orderId` | Customer | Order tracking |
| GET | `/fso` | FSO | FSO tracking |
| GET | `/` | Admin/Client | All events |
| POST | `/` | Admin/Client/FSO | Create event |
| DELETE | `/:id` | Admin | Delete event |

---

## Backend Modules Breakdown

### Core Modules (5)

| Module | Controllers | Routes | Validators |
|--------|------------|--------|------------|
| **Shared** | authController, chatController, notificationController, categoryController, reviewController, uploadController, stripeController, addressController, publicController, productTrackingController | 10 files | 3 files |
| **Client** | productController, orderController, customerController, commissionController, cartController, paymentController, paymentDataController, ordersDataController, sellerController, refundController, returnPolicyController, exchangeController | 11 files | 12 files |
| **Customer** | customerAuthController, customerController, returnController | 3 files | 2 files |
| **Field Sales Officer** | fsoController, visitController | 2 controllers + 5 routes | - |
| **Super Admin** | adminController | 1 file | 1 file |

### Extended Modules (11)

| Module | Purpose |
|--------|---------|
| **gamification** | Badges, achievements, leaderboards, missions, streaks |
| **reports** | Sales analytics, revenue reports, profit analysis |
| **wallet** | User wallets, transactions, withdrawals |
| **campaign** | Marketing campaigns (email/SMS/WhatsApp/push) |
| **compliance** | Compliance tracking, audit logs |
| **referral** | Referral tracking, bonus payouts |
| **cms** | Content management (pages, blog, FAQ, help) |
| **lead** | Lead management, scoring, conversion |
| **support** | Support ticket system |
| **organization** | Business units, regional offices, branches, territories |
| **incentive** | Incentive rules, payout management |
| **workflow** | Automation workflows, approval chains |

---

## Real-Time Chat

### Socket.io Events
| Event | Direction | Description |
|-------|-----------|-------------|
| `connection` | Client->Server | Authenticated via JWT |
| `join_chat` | Client->Server | Join chat room |
| `leave_chat` | Client->Server | Leave chat room |
| `send_message` | Client->Server | Send message (text/image/file/order/product) |
| `typing` | Client->Server | Typing indicator |
| `stop_typing` | Client->Server | Stop typing |
| `mark_read` | Client->Server | Mark messages as read |
| `online_users` | Server->Client | Broadcast online user list |
| `new_message` | Server->Client | New message in chat |
| `message_notification` | Server->Client | Notification to offline participants |
| `user_typing` | Server->Client | Someone is typing |
| `user_stop_typing` | Server->Client | Someone stopped typing |
| `messages_read` | Server->Client | Messages marked as read |
| `joined_chat` / `left_chat` | Server->Client | Room join/leave confirmation |

### Online Users
- In-memory Map: `userId -> {userId, socketId, user}`
- Broadcast on connect/disconnect

---

## Payment Integration

### Razorpay
1. `POST /payments/razorpay/create-order` -> Creates order via Razorpay API
2. `POST /payments/razorpay/verify` -> Verifies signature (HMAC-SHA256)

### Stripe
1. `POST /payments/stripe/create-intent` -> Creates PaymentIntent
2. `POST /webhooks/stripe/webhook` -> Handles webhook events (raw body)
3. `POST /webhooks/stripe/confirm` -> Confirms payment

### Manual Payments
- `POST /payments/manual` -> Records cash/bank/UPI/cheque payments
- Refunds: `PUT /payments/:id/refund` (admin only)

---

## File Upload

### Flow
1. Multer receives file (10MB limit, images+PDFs+docs)
2. `uploadService` tries Cloudinary first
3. Falls back to local `uploads/` directory if Cloudinary fails/unconfigured
4. Returns `{url, publicId, format, width, height}`

### Endpoints
- Avatar upload
- Product images (max 4 per request)
- Color variant images
- Delete by index

---

## Email & SMS

### Email (Nodemailer)
- Transport: Gmail SMTP (configurable)
- Templates: Registration confirmation, Order confirmation, Order status update
- Fallback: Console logging in development

### SMS (Twilio)
- Used for OTP verification
- Configurable via `TWILIO_*` env vars

---

## Security

| Layer | Implementation |
|-------|---------------|
| HTTPS | Helmet headers |
| XSS | xss-clean middleware |
| HTTP Params Pollution | hpp |
| Rate Limiting | 1000 req/15min (general), 100 req/15min (auth) |
| CORS | Configurable origin, credentials |
| JWT | 30-day expiry, cookie + header |
| Password | bcryptjs (10 salt rounds) |
| File Upload | Type + size validation |
| Input Validation | express-validator + Zod on mutating routes |

---

## Middleware Stack (app.js order)

1. Stripe webhook (raw body)
2. JSON parser (10mb limit)
3. URL-encoded parser
4. Cookie parser
5. Helmet
6. XSS-Clean
7. HPP
8. CORS
9. Compression
10. Rate Limiter (general)
11. Auth Rate Limiter
12. Morgan (logging)
13. Static files (/uploads)
14. Health check (/health)
15. Route mounting (43 mounts across all modules)
16. 404 handler
17. Error handler

---

## Frontend Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19.2 + TypeScript 6 |
| Build Tool | Vite 8.1 |
| Styling | Tailwind CSS 4.3 + tw-animate-css |
| UI Library | shadcn/ui (base-nova style, lucide icons) |
| Routing | React Router DOM 7.18 |
| Validation | Zod 4.4 |
| Real-time | Socket.io-client 4.8 |
| Icons | Lucide React + React Icons (Fi) |
| Font | Geist Variable (Cyrillic, Latin, Vietnamese) |
| Utilities | class-variance-authority, clsx, tailwind-merge |
| State | React Context (AuthContext) |

---

## Frontend Project Structure

```
frontend/
├── index.html                      # Entry HTML
├── package.json                    # Dependencies & scripts
├── tsconfig.json                   # TypeScript config (strict, ES2023)
├── vite.config.ts                  # Vite + React + Tailwind + @ alias
├── components.json                 # shadcn/ui config (base-nova)
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.tsx                    # React root mount
    ├── App.tsx                     # Router + all route definitions
    ├── index.css                   # Tailwind CSS imports + global styles
    │
    ├── assets/
    │   └── hero.png                # Hero banner image
    │
    ├── components/
    │   ├── Footer.tsx              # Public site footer
    │   ├── ProtectedRoute.tsx      # Auth guard + role check
    │   ├── Toaster.tsx             # Toast notification wrapper
    │   ├── dashboard/
    │   │   ├── DashboardLayout.tsx # Sidebar + header + outlet (all 5 roles)
    │   │   ├── DataTable.tsx       # Reusable data table component
    │   │   ├── Modal.tsx           # Reusable modal dialog
    │   │   ├── StatCard.tsx        # Statistics card component
    │   │   └── StatusBadge.tsx     # Status badge + formatters (date, currency)
    │   └── ui/                     # shadcn/ui components
    │       ├── avatar.tsx
    │       ├── badge.tsx
    │       ├── button.tsx
    │       ├── card.tsx
    │       ├── dropdown-menu.tsx
    │       ├── input.tsx
    │       ├── separator.tsx
    │       ├── sheet.tsx
    │       ├── skeleton.tsx
    │       ├── tabs.tsx
    │       ├── toast.tsx
    │       └── pages/
    │           └── navbar.tsx      # Public site navigation bar
    │
    ├── contexts/
    │   └── AuthContext.tsx          # Auth state: user, login, register, logout
    │
    ├── data/
    │   └── products.ts             # Product types + API mapper + placeholder images
    │
    ├── hooks/
    │   ├── use-cart.ts             # Cart state management hook
    │   ├── use-toast.ts            # Toast notification hook
    │   └── use-wishlist.ts         # Wishlist state management hook
    │
    ├── lib/
    │   ├── api.ts                  # ApiClient class (all API endpoints)
    │   ├── socket.ts               # Socket.io client (connect, disconnect, token)
    │   ├── utils.ts                # cn() utility (clsx + tailwind-merge)
    │   └── validations.ts          # Zod schemas (login, register)
    │
    └── pages/
        ├── Home.tsx                # Landing page (hero, featured, categories)
        ├── Shop.tsx                # Product browsing + search + filters
        ├── ProductDetail.tsx       # Product detail page
        ├── Categories.tsx          # Category browsing
        ├── Checkout.tsx            # Checkout flow
        ├── PaymentPage.tsx         # Payment processing
        ├── OrderConfirmPage.tsx    # Order confirmation
        ├── OrderConfirmation.tsx   # Order success page
        ├── Login.tsx               # Multi-role login (Customer/Client/FSO/Admin)
        ├── Register.tsx            # Multi-role registration (Customer/Client/FSO)
        ├── ForgotPassword.tsx      # Password reset request
        ├── ResetPassword.tsx       # Password reset form
        ├── NotFound.tsx            # 404 page
        ├── PrivacyPolicy.tsx       # Privacy policy page
        │
        ├── admin/                  # Super Admin + Admin dashboard pages
        │   ├── OverviewPage.tsx        # Dashboard overview with stats
        │   ├── UsersPage.tsx           # User management
        │   ├── ClientsPage.tsx         # Client management (super_admin)
        │   ├── FSOsPage.tsx            # FSO management (super_admin)
        │   ├── CustomersPage.tsx       # Customer management
        │   ├── OrdersPage.tsx          # Order management
        │   ├── ProductsPage.tsx        # Product management
        │   ├── CategoriesPage.tsx      # Category management (admin)
        │   ├── CommissionsPage.tsx     # Commission management
        │   ├── PaymentsPage.tsx        # Payment records
        │   ├── AdminReturnsExchangesRefundsPage.tsx  # Returns management
        │   ├── AdminSellersPage.tsx    # Seller management (super_admin)
        │   ├── TrackingPage.tsx        # Tracking events
        │   ├── CampaignsPage.tsx       # Marketing campaigns
        │   ├── WorkflowsPage.tsx       # Automation workflows
        │   ├── ReportsPage.tsx         # Analytics reports
        │   ├── NotificationsPage.tsx   # Notification management
        │   └── SettingsPage.tsx        # Platform settings
        │
        ├── client/                 # Client (seller) dashboard pages
        │   ├── ClientOverviewPage.tsx      # Dashboard overview
        │   ├── ClientProductsPage.tsx      # Product management
        │   ├── ClientOrdersPage.tsx        # Order management
        │   ├── ClientCustomersPage.tsx     # CRM customer management
        │   ├── ClientCommissionsPage.tsx   # Commission tracking
        │   ├── ClientPaymentsPage.tsx      # Payment records
        │   ├── ClientSellersPage.tsx       # Seller management
        │   ├── ClientReturnsExchangesRefundsPage.tsx  # Returns
        │   ├── ClientTrackingPage.tsx      # Tracking events
        │   ├── ClientReportsPage.tsx       # Analytics reports
        │   ├── ClientChatPage.tsx          # Chat with FSO/Admin
        │   ├── ClientNotificationsPage.tsx # Notifications
        │   └── ClientSettingsPage.tsx      # Account settings
        │
        ├── fso/                    # Field Sales Officer dashboard pages
        │   ├── FSOOverviewPage.tsx         # Dashboard overview
        │   ├── FSOOrdersPage.tsx           # Order management
        │   ├── FSOCustomersPage.tsx        # Customer management
        │   ├── FSOLeadsPage.tsx            # Lead management
        │   ├── FSOVisitsPage.tsx           # Field visit tracking
        │   ├── FSOProductsPage.tsx         # Product catalog browsing
        │   ├── FSOCommissionsPage.tsx      # Commission tracking
        │   ├── FSOTrackingPage.tsx         # Tracking events
        │   ├── FSOReturnsExchangesRefundsPage.tsx  # Returns
        │   ├── FSOMessagesPage.tsx         # Messages/notifications
        │   ├── FSOChatPage.tsx             # Chat with Customer/Admin
        │   ├── FSOHelpPage.tsx             # Help center
        │   └── FSOSettingsPage.tsx         # Account settings
        │
        └── customer/               # Customer dashboard pages
            ├── CustomerOverviewPage.tsx    # Dashboard overview
            ├── CustomerOrdersPage.tsx      # Order history
            ├── CustomerWishlistPage.tsx    # Wishlist
            ├── CustomerCartPage.tsx        # Shopping cart
            ├── CustomerAddressesPage.tsx   # Address management
            ├── CustomerActivityPage.tsx    # Activity history
            ├── CustomerMessagesPage.tsx    # Messages/notifications
            ├── CustomerSettingsPage.tsx    # Account settings
            ├── CustomerReturnPoliciesPage.tsx  # Return policies
            ├── CustomerReviewsPage.tsx     # Product reviews
            ├── CustomerTrackingPage.tsx    # Order tracking
            ├── CustomerChatPage.tsx        # Chat with Seller/Support
            └── CustomerHelpPage.tsx        # Help center
```

**File count:** 91 source files (103 after removing dead code in cleanup)

---

## Frontend Architecture

### Role-Based Routing

5 protected dashboards, each with role-gated access:

| Route Prefix | Role | Dashboard |
|-------------|------|-----------|
| `/super_admin/dashboard/*` | `super_admin` | Full platform management |
| `/admin/dashboard/*` | `admin` | Operational management |
| `/client/dashboard/*` | `client` | Seller/merchant dashboard |
| `/field_sales_officer/dashboard/*` | `field_sales_officer` | Field sales dashboard |
| `/customer/dashboard/*` | `customer` | Customer self-service |

### Home Redirect Logic

| Role | Home Redirect |
|------|--------------|
| `customer` | `/` (public storefront) |
| `super_admin` | `/super_admin/dashboard` |
| `admin` | `/admin/dashboard` |
| `client` | `/client/dashboard` |
| `field_sales_officer` | `/field_sales_officer/dashboard` |

### Login Flow

4 login tabs on `/login`: Customer, Client, FSO, Super Admin

- Customer uses `/auth/customer/login` endpoint
- All others use `/auth/login` endpoint
- On success, redirects to role-specific dashboard

### Registration

3 registration options on `/register`: Customer, Client, FSO

- Customer uses `/auth/customer/register` endpoint
- Client/FSO use `/auth/register` endpoint

---

## Frontend State Management

### AuthContext (`contexts/AuthContext.tsx`)

| State | Type | Description |
|-------|------|-------------|
| `user` | `User \| null` | Current authenticated user |
| `loading` | `boolean` | Initial auth check in progress |

| Method | Description |
|--------|-------------|
| `login(email, password, role, rememberMe?)` | Authenticate and set user |
| `register(data)` | Register new user |
| `logout()` | Clear auth state |

### Socket Connection (`lib/socket.ts`)

- Lazy initialization with JWT token from localStorage
- Auto-connect on first `getSocket()` call
- Token refresh via `updateSocketToken()`
- Clean disconnect via `disconnectSocket()`

### API Client (`lib/api.ts`)

- Single `ApiClient` class with 100+ methods
- Base URL from `VITE_API_URL` env var (default: `http://localhost:5000/api/v1`)
- Automatic JWT token injection via `Authorization: Bearer` header
- Credentials included for cookie-based auth
- Structured error handling with `ApiError` type

---

## Frontend Pages & Components

### Public Pages (with Navbar + Footer)
| Page | Route | Purpose |
|------|-------|---------|
| Home | `/` | Landing page, featured products, categories |
| Shop | `/shop` | Product browsing + search + filters |
| Product Detail | `/product/:id` | Single product view |
| Categories | `/categories` | Category browsing |
| Checkout | `/checkout` | Order checkout flow |
| Payment | `/checkout/payment` | Payment processing |
| Order Confirm | `/checkout/payment/confirm` | Order confirmation |
| Privacy Policy | `/privacy` | Legal page |

### Auth Pages (no Navbar/Footer)
| Page | Route | Purpose |
|------|-------|---------|
| Login | `/login` | Multi-role login (4 tabs) |
| Register | `/register` | Multi-role registration (3 tabs) |
| Forgot Password | `/forgot-password` | Password reset request |
| Reset Password | `/reset-password/:token` | Password reset form |

### Dashboard Pages (with Sidebar + Header)
| Role | Pages | Sidebar Nav Items |
|------|-------|-------------------|
| Super Admin | 17 | Dashboard, Clients, FSOs, Customers, Orders, Products, Sellers, Returns, Commissions, Payments, Campaigns, Workflows, Reports, Notifications, Settings |
| Admin | 13 | Overview, Users, Customers, Products, Orders, Categories, Returns, Commissions, Payments, Campaigns, Reports, Notifications, Settings |
| Client | 13 | Dashboard, Products, Orders, Customers, Tracking, Commissions, Payments, Sellers, Returns, Reports, Chat, Notifications, Settings |
| FSO | 13 | Dashboard, Orders, Customers, Leads, Visits, Products, Commissions, Tracking, Returns, Messages, Chat, Help, Settings |
| Customer | 13 | Home, Dashboard, Orders, Tracking, Return Policies, Wishlist, Cart, Reviews, Addresses, Activity, Notifications, Settings, Chat, Help |

---

## Frontend API Layer

### API Endpoint Groups (from `lib/api.ts`)

| Group | Methods | Prefix |
|-------|---------|--------|
| Auth | register, login, logout, getMe, forgotPassword, resetPassword, updateProfile, updatePassword | `/auth/*` |
| Admin | dashboard, users, products, orders, payments, commissions, customers, notifications, settings | `/admin/*` |
| Products | CRUD, stats, categories, low-stock, search, stock update, bulk update | `/products/*` |
| Orders | CRUD, stats, status update, cancel | `/orders/*` |
| Customers (CRM) | CRUD, stats, assign-fso, addresses, notes, orders | `/customers/*` |
| Commissions | list, stats, approve, reject, pay, bulk operations | `/commissions/*` |
| Cart & Wishlist | CRUD operations | `/cart/*` |
| Payments | my payments, order payments, Razorpay, Stripe, manual | `/payments/*` |
| FSO | profile, orders, customers, products, cart, visits, commissions | `/fso/*` |
| Customer | profile, orders, wishlist, addresses, notifications, returns | `/customer/*` |
| Chats | list, direct, support, messages, read, close, search | `/chats/*` |
| Notifications | list, unread count, mark read, delete | `/notifications/*` |
| Reviews | product reviews, my reviews, create | `/reviews/*` |
| Reports | sales, revenue, profit, dashboard, AI, export | `/reports/*` |
| Wallet | balance, transactions, summary, withdrawals | `/wallet/*` |
| Leads | stats, funnel, CRUD, convert, distribute | `/leads/*` |
| Campaigns | CRUD, stats, overview | `/campaigns/*` |
| Gamification | leaderboard, achievements, streak, level, badges, missions | `/gamification/*` |
| Incentives | eligibility, claim, my incentives | `/incentives/*` |
| Tracking | track, stats, entity, customer, FSO, events | `/tracking/*` |
| Returns | customer returns, admin returns, approve/reject/refund | `/returns/*`, `/customer/returns` |
| Refunds | CRUD, process, cancel, stats | `/refunds/*` |
| Return Policies | CRUD, by product | `/return-policies/*` |
| Exchanges | CRUD, approve, ship, deliver, cancel, stats | `/exchanges/*` |
| Sellers | CRUD, verify, approve/reject profile, stats | `/sellers/*` |
| Support | tickets CRUD, messages, close | `/support/*` |
| Categories | tree, list, detail | `/categories/*` |
| Public | products, categories, search, delivery check | `/public/*` |
| Upload | avatar, product images, color variant images | `/upload/*` |
| CMS | pages list | `/cms/*` |
| Referrals | (via incentive routes) | - |

---

## Frontend Integration Notes

### Auth Headers
```
Authorization: Bearer <token>
```
Or use httpOnly cookie (auto-sent with `credentials: "include"`).

### Key Frontend Pages -> Backend APIs
| Frontend Page | Primary APIs |
|--------------|-------------|
| Home | `/public/products`, `/public/categories` |
| Shop | `/public/products/search`, `/public/products` |
| Product Detail | `/public/products/:id`, `/reviews/product/:id` |
| Cart | `/cart/*` |
| Wishlist | `/cart/wishlist` |
| Login/Register | `/auth/login`, `/auth/customer/login`, `/auth/register` |
| Customer Dashboard | `/customer/profile`, `/customer/orders` |
| Client Dashboard | `/products/stats`, `/orders/stats`, `/customers/stats` |
| FSO Dashboard | `/fso/commissions/dashboard`, `/fso/visits/stats` |
| Admin Panel | `/admin/*` |
| Chat | `/chats/*` + Socket.io |
| Orders | `/orders/*`, `/customer/orders` |
| Payments | `/payments/*` |

### Status Codes
| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Validation error |
| 401 | Not authenticated |
| 403 | Not authorized |
| 404 | Resource not found |
| 500 | Server error |

### Response Format
```json
{
  "success": true,
  "message": "...",
  "data": { ... },
  "pagination": { "page": 1, "limit": 10, "total": 100, "pages": 10 }
}
```

### Role Connection Map

```
┌─────────────┐     Chat + Orders + Commissions      ┌──────────────┐
│   Admin     │◄─────────────────────────────────────►│  Super Admin │
│   (admin)   │     Shared management endpoints        │ (super_admin)│
└──────┬──────┘                                       └──────────────┘
       │
       │ Manage Users, Products, Orders, Commissions
       │ Chat (support)
       ▼
┌──────────────┐    Orders + Commissions + Chat     ┌──────────────────┐
│    Client    │◄──────────────────────────────────►│  Field Sales     │
│   (seller)   │    FSO creates orders for client's │   Officer (FSO)  │
└──────┬───────┘    customers                        └────────┬─────────┘
       │                                                      │
       │ Sell products                                        │ Manage customers
       │ Process orders                                       │ Log visits
       │                                                      │ Earn commissions
       ▼                                                      ▼
┌──────────────────────────────────────────────────────────────────────┐
│                         Customer                                     │
│  - Browse & buy products (public storefront)                         │
│  - Track orders, manage wishlist/cart                                │
│  - Chat with seller (Client) or support (Admin)                      │
│  - Request returns/refunds                                           │
└──────────────────────────────────────────────────────────────────────┘
```
