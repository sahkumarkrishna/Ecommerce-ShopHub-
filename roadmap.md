# ShopHub - Backend Code Roadmap

> Complete architecture, API, database, and feature map for the Sales Management System backend.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Environment Config](#environment-config)
4. [Database Models (15)](#database-models)
5. [Authentication & Authorization](#authentication--authorization)
6. [API Endpoints (100+)](#api-endpoints)
7. [Modules Breakdown](#modules-breakdown)
8. [Real-Time Chat (Socket.io)](#real-time-chat)
9. [Payment Integration](#payment-integration)
10. [File Upload](#file-upload)
11. [Email & SMS](#email--sms)
12. [Security](#security)
13. [Middleware Stack](#middleware-stack)
14. [Frontend Integration Notes](#frontend-integration-notes)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js + Express 4.18 |
| Database | MongoDB + Mongoose 8 |
| Auth | JWT (30-day tokens, cookie + header) |
| Real-time | Socket.io 4.8 |
| Payments | Razorpay + Stripe |
| File Storage | Cloudinary (with local fallback) |
| SMS | Twilio |
| Email | Nodemailer (Gmail SMTP) |
| Security | Helmet, XSS-Clean, HPP, Mongo-Sanitize, Rate-Limiting |
| Validation | Express-Validator |
| File Upload | Multer (10MB limit) |

---

## Project Structure

```
backend/
├── .env / .env.example
├── package.json
├── uploads/                    # Local file storage fallback
└── src/
    ├── app.js                  # Express app + all middleware + route mounting
    ├── server.js               # HTTP server + Socket.io init
    ├── config/
    │   ├── db.js               # MongoDB connection
    │   ├── env.js              # Environment variable loader
    │   └── seedAdmin.js        # Auto-seed super_admin on startup
    ├── middleware/
    │   ├── auth.js             # protect, authorize, optionalAuth, ownerOrAdmin, clientOwnsResource, fsoOwnsResource
    │   ├── errorHandler.js     # Global error handler (CastError, duplicate, JWT, Multer)
    │   ├── upload.js           # Multer config (images, PDFs, docs)
    │   └── validate.js         # Express-validator wrapper + custom Indian validators (GST, PAN, PIN, Phone)
    ├── models/                 # 15 Mongoose models
    ├── modules/
    │   ├── shared/             # Auth, Chat, Notifications, Upload, Categories, Reviews, Tracking, Stripe, Addresses, Public
    │   ├── client/             # Products, Orders, Customers, Commissions, Cart, Payments
    │   ├── customer/           # Customer Auth, Self-service, Returns
    │   ├── fieldSalesOfficer/  # FSO Orders, Customers, Commissions, Products, Visits
    │   └── superAdmin/         # Admin Dashboard, User/Order/Product/Payment/Commission management, Settings
    ├── sockets/
    │   └── chatSocket.js       # WebSocket handlers (join, message, typing, read receipts, online users)
    └── utils/
        ├── asyncHandler.js     # Async error wrapper
        ├── emailService.js     # Nodemailer transport + email templates
        ├── errorResponse.js    # Custom Error class with statusCode
        ├── paymentService.js   # Razorpay + Stripe SDK wrappers
        └── uploadService.js    # Cloudinary upload/delete with local fallback
```

---

## Environment Config

| Variable | Purpose | Default |
|----------|---------|---------|
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment | development |
| `MONGODB_URI` | MongoDB connection | mongodb://localhost:27017/sales-management |
| `JWT_SECRET` | Token signing key | (must set) |
| `JWT_EXPIRE` | Token expiry | 30d |
| `CLIENT_URL` | Frontend URL (CORS) | http://localhost:5173 |
| `CLOUDINARY_*` | File storage | (optional, falls back to local) |
| `TWILIO_*` | SMS (OTP) | (optional) |
| `EMAIL_*` | SMTP email | (optional, logs to console in dev) |
| `RAZORPAY_*` | Razorpay payments | (optional) |
| `STRIPE_*` | Stripe payments | (optional) |
| `SUPER_ADMIN_EMAIL/PASSWORD` | Auto-seeded admin | (optional) |

---

## Database Models

### 1. User (Auth & Profile)
```
Fields: name, email, password (hashed), phone, avatar, role, isActive, lastLogin
Roles: customer | client | field_sales_officer | admin | super_admin
Client fields: company{name,addr,gst,logo}, gstNumber, panNumber, bankDetails, upiId, profileStatus
FSO fields: dateOfBirth, gender, aadhaarNumber, skills, experience, emergencyContact, rating
Customer fields: savedPaymentMethods[], defaultShippingAddress
Location: GeoJSON Point with 2dsphere index
Preferences: notificationPreferences, privacySettings
Methods: matchPassword()
```

### 2. Customer (B2B/CRM)
```
Fields: name, email, phone, companyName, gstNumber, panNumber
Classification: type(retail|wholesale|distributor|institutional), tier(bronze|silver|gold|platinum)
Credit: creditLimit, creditUsed, paymentTerms
Status: active|inactive|blocked|lead
Source: walk_in|referral|online|cold_call|exhibition
Addresses: embedded addressSchema[]
Notes: content, isInternal, createdBy
Stats: totalOrders, totalSpent, lastOrderDate
Virtuals: availableCredit, displayName
```

### 3. Product
```
Fields: name, description, sku (unique), category, subCategory, brand
Pricing: price, compareAtPrice, costPrice
Inventory: stock, lowStockThreshold, trackInventory
Variants: colorVariants[{name, hexCode, images[], sizes[{name,sku,price,stock}]}]
         availableSizes[], availableColors[], variants[] (legacy)
Images: images[{url, alt, isPrimary}]
SEO: seoTitle, seoDescription, seoKeywords[]
Status: draft|active|inactive|archived, isFeatured
Tax: taxRate, taxInclusive
Shipping: weight, dimensions{l,w,h}
Owner: User (client)
Virtuals: discountPercentage, isLowStock, inStock
```

### 4. Category
```
Fields: name, slug (auto-generated, unique), description, image, icon
Hierarchy: parent (self-ref), ancestors[]
Ordering: sortOrder, isActive
Virtual: children (sub-categories)
```

### 5. Cart
```
User: one cart per user (unique)
Items: [{product, quantity, variant, price, addedAt}]
Wishlist: [{product, addedAt}]
Virtuals: totalItems, totalPrice, wishlistCount
```

### 6. Order
```
Order number: auto-generated (ORDyymmdd0001)
Refs: client, customer, fieldSalesOfficer
Items: [{product, variant, name, sku, price, quantity, discount, taxRate, taxAmount, total}]
Pricing: subtotal, discount, discountType(%|fixed), taxAmount, shippingCost, total
Commission: {rate, amount}
Status flow: draft → pending → confirmed → processing → packed → shipped → out_for_delivery → delivered → completed
             ↳ cancelled, returned, refunded
Payment: paymentStatus(pending|partial|paid|refunded|failed), paymentMethod
Addresses: shippingAddress, billingAddress (with GST for B2B)
Methods: calculateTotals(), updateStatus() with valid transitions
```

### 7. Payment
```
Refs: order, user, client
Amount: amount, currency (INR)
Method: razorpay|stripe|cash|bank_transfer|upi|cheque|other
Status: pending|processing|completed|failed|refunded|partially_refunded
Gateway: razorpay|stripe|manual + gatewayOrderId/PaymentId/Signature
Refund: refundAmount, refundReason, refundedAt
```

### 8. Review
```
Refs: product, user, order
Rating: 1-5
Content: title, comment, images[]
Flags: isVerifiedPurchase, isApproved
Engagement: helpfulCount, helpfulBy[]
Seller reply: comment, repliedBy, repliedAt
Unique constraint: one review per user per product
Static: getAverageRating()
```

### 9. Notification
```
Refs: recipient, sender
Type: 23 types (order_placed, payment_received, commission_approved, new_message, etc.)
Content: title, message, data(Mixed), link
Status: isRead, readAt
```

### 10. Chat
```
Participants: [{user, role(client|fso|admin|support), isActive, unreadCount, lastReadAt}]
Messages: [{sender, content, type(text|image|file|system|order|product), attachments[], readBy[]}]
Types: direct|group|support|order|customer
Refs: client, fieldSalesOfficer, customer, order
Status: active|closed|archived|pending
Priority: low|medium|high|urgent
Methods: addMessage(), markAsRead()
Static: getOrCreateDirectChat()
```

### 11. Commission
```
Refs: fieldSalesOfficer, client, order, customer
Amounts: orderAmount, commissionRate, commissionAmount
Status: pending|approved|rejected|paid|cancelled
Period: year, month, week (auto-set on save)
Payment: paidBy, paidAt, paymentReference, paymentMethod
Static: calculateForOrder(), getSummaryForFSO(), getMonthlyReport()
```

### 12. Visit (FSO Field Visits)
```
Refs: fieldSalesOfficer
Info: customerName, customerPhone, location
Type: sales|follow_up|delivery|support|new_prospect
Outcome: successful|partial|no_response|rescheduled|cancelled
Data: orderAmount, visitDate, visitTime, notes
```

### 13. ProductTracking (Audit Log)
```
Entity: entityType(product|order), entityId
Refs: order, product, client, fieldSalesOfficer, customer
Event: 27 event types (created, updated, order_shipped, payment_received, etc.)
Status: info|success|warning|error
Location: city, state, country
Performer: performedBy, performedByRole
Flags: isPublic, trackingNumber
```

### 14. ReturnRequest
```
Return number: auto-generated (RETyymmdd0001)
Refs: order, customer, client, requestedBy
Items: [{product, name, sku, quantity, price, reason(defective|damaged|wrong_item|...), condition}]
Type: return|refund|exchange
Status: pending|approved|rejected|return_shipped|return_received|refund_processed|completed|cancelled
Refund: totalRefundAmount, refundMethod(original|store_credit|bank_transfer)
```

### 15. PlatformSettings (Singleton)
```
Site: siteName, siteDescription, logo, favicon, contactEmail, contactPhone, address
Commerce: currency(INR), taxRate, shippingCost, freeShippingThreshold, minOrderAmount, maxOrderAmount
Commission: defaultCommissionRate, minPayoutAmount, payoutSchedule
Notifications: emailNotifications, smsNotifications
Maintenance: maintenanceMode, maintenanceMessage
Social: facebook, twitter, instagram, linkedin
Payment gateways: razorpay{enabled,keyId}, stripe{enabled,publishableKey}
```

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
1. Register → auto-hashed password (bcrypt, 10 rounds)
2. Login → JWT token (30 days) set in cookie + response
3. Protect middleware → verifies token, attaches `req.user`
4. Role check → `authorize()` middleware

---

## API Endpoints

### Base URL: `/api/v1`

---

### Auth (Shared) - `/api/v1/auth`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Register (client/FSO/customer) |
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
| GET | `/id` | Customer | Return detail |
| PUT | `/id/cancel` | Customer | Cancel return |

### Admin Returns - `/api/v1/returns`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Admin/Client | List all returns |
| GET | `/id` | Admin/Client | Return detail |
| PUT | `/id/approve` | Admin/Client | Approve return |
| PUT | `/id/reject` | Admin/Client | Reject return |
| PUT | `/id/receive` | Admin/Client | Mark received |
| PUT | `/id/process-refund` | Admin | Process refund |
| PUT | `/id/complete` | Admin/Client | Complete return |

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

## Modules Breakdown

### Module: Shared
```
Controllers: authController, chatController, notificationController, categoryController,
             reviewController, uploadController, stripeController, addressController,
             publicController, productTrackingController
Routes: 10 route files
Validators: authValidator, chatValidator, reviewValidator
```

### Module: Client
```
Controllers: productController, orderController, customerController, commissionController,
             cartController, paymentController
Routes: 6 route files
Validators: productValidator, orderValidator, customerValidator, commissionValidator,
            cartValidator, paymentValidator
```

### Module: Customer
```
Controllers: customerAuthController, customerController, returnController
Routes: customerAuthRoutes, customerRoutes, returnRoutes (2 routers)
Validators: customerAuthValidator, customerValidator
```

### Module: Field Sales Officer
```
Controllers: fsoController, visitController (reuses client controllers for orders/customers/commissions/products)
Routes: fsoOrderRoutes, fsoCustomerRoutes, fsoCommissionRoutes, fsoProductRoutes, fsoVisitRoutes
```

### Module: Super Admin
```
Controllers: adminController
Routes: adminRoutes (single file, all admin endpoints)
Validators: adminValidator
```

---

## Real-Time Chat

### Socket.io Events
| Event | Direction | Description |
|-------|-----------|-------------|
| `connection` | Client→Server | Authenticated via JWT |
| `join_chat` | Client→Server | Join chat room |
| `leave_chat` | Client→Server | Leave chat room |
| `send_message` | Client→Server | Send message (text/image/file/order/product) |
| `typing` | Client→Server | Typing indicator |
| `stop_typing` | Client→Server | Stop typing |
| `mark_read` | Client→Server | Mark messages as read |
| `online_users` | Server→Client | Broadcast online user list |
| `new_message` | Server→Client | New message in chat |
| `message_notification` | Server→Client | Notification to offline participants |
| `user_typing` | Server→Client | Someone is typing |
| `user_stop_typing` | Server→Client | Someone stopped typing |
| `messages_read` | Server→Client | Messages marked as read |
| `joined_chat` / `left_chat` | Server→Client | Room join/leave confirmation |

### Online Users
- In-memory Map: `userId → {userId, socketId, user}`
- Broadcast on connect/disconnect

---

## Payment Integration

### Razorpay
1. `POST /payments/razorpay/create-order` → Creates order via Razorpay API
2. `POST /payments/razorpay/verify` → Verifies signature (HMAC-SHA256)

### Stripe
1. `POST /payments/stripe/create-intent` → Creates PaymentIntent
2. `POST /webhooks/stripe/webhook` → Handles webhook events (raw body)
3. `POST /webhooks/stripe/confirm` → Confirms payment

### Manual Payments
- `POST /payments/manual` → Records cash/bank/UPI/cheque payments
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
| NoSQL Injection | express-mongo-sanitize |
| HTTP Params Pollution | hpp |
| Rate Limiting | 1000 req/15min (general), 100 req/15min (auth) |
| CORS | Configurable origin, credentials |
| JWT | 30-day expiry, cookie + header |
| Password | bcrypt (10 salt rounds) |
| File Upload | Type + size validation |
| Input Validation | express-validator on all mutating routes |

---

## Middleware Stack (app.js order)

1. Stripe webhook (raw body)
2. JSON parser (10mb limit)
3. URL-encoded parser
4. Cookie parser
5. Helmet
6. Mongo-Sanitize
7. XSS-Clean
8. HPP
9. CORS
10. Compression
11. Rate Limiter (general)
12. Auth Rate Limiter
13. Static files (/uploads)
14. Health check (/health)
15. Route mounting (all modules)
16. 404 handler
17. Error handler

---

## Frontend Integration Notes

### Auth Headers
```
Authorization: Bearer <token>
```
Or use httpOnly cookie (auto-sent).

### Key Frontend Pages → Backend APIs
| Frontend Page | Primary APIs |
|--------------|-------------|
| Home | `/public/products`, `/public/categories` |
| Shop | `/public/products/search`, `/public/products` |
| Product Detail | `/public/products/:id`, `/reviews/product/:id` |
| Cart | `/cart/*` |
| Wishlist | `/cart/wishlist` |
| Login/Register | `/auth/login`, `/auth/customer/login`, `/auth/register` |
| Customer Dashboard | `/customer/profile`, `/customer/orders` |
| Client Dashboard | `/admin/dashboard`, `/products/stats`, `/orders/stats` |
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
