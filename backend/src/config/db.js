const mysql = require('mysql2/promise');
const config = require('./env');

let pool;

const connectDB = async () => {
  try {
    pool = mysql.createPool({
      ...config.mysql,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });

    const connection = await pool.getConnection();
    console.log(`MySQL Connected: ${connection.config.host}:${connection.config.port}/${connection.config.database}`);
    connection.release();

    await createTables();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const getPool = () => {
  if (!pool) throw new Error('Database pool not initialized. Call connectDB first.');
  return pool;
};

const createTables = async () => {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('customer','client','field_sales_officer','admin','super_admin') DEFAULT 'client',
        phone VARCHAR(20) UNIQUE,
        avatar VARCHAR(500) DEFAULT '',
        company_name VARCHAR(100),
        company_address VARCHAR(255),
        company_gstNumber VARCHAR(50),
        company_phone VARCHAR(20),
        company_email VARCHAR(255),
        company_logo VARCHAR(500),
        company_description TEXT,
        employeeId VARCHAR(100) UNIQUE,
        department VARCHAR(100),
        hireDate DATETIME,
        manager_id INT,
        assignedOfficer_id INT,
        commissionRate DECIMAL(5,2) DEFAULT 0,
        isActive BOOLEAN DEFAULT TRUE,
        lastLogin DATETIME,
        resetPasswordToken VARCHAR(255),
        resetPasswordExpire DATETIME,
        location_type ENUM('Point') DEFAULT 'Point',
        location_coordinates JSON,
        lastLocationUpdate DATETIME,
        address_street VARCHAR(255),
        address_city VARCHAR(100),
        address_state VARCHAR(100),
        address_postalCode VARCHAR(20),
        address_country VARCHAR(50) DEFAULT 'India',
        gstNumber VARCHAR(50),
        panNumber VARCHAR(50),
        businessRegistrationNumber VARCHAR(100),
        businessCategory VARCHAR(100),
        website VARCHAR(255),
        bankDetails_accountNumber VARCHAR(50),
        bankDetails_ifscCode VARCHAR(20),
        bankDetails_bankName VARCHAR(100),
        upiId VARCHAR(100),
        profileStatus ENUM('pending','approved','rejected') DEFAULT 'pending',
        dateOfBirth DATE,
        gender ENUM('male','female','other'),
        aadhaarNumber VARCHAR(20),
        skills JSON,
        preferredArea VARCHAR(255),
        experience DECIMAL(5,2) DEFAULT 0,
        emergencyContact_name VARCHAR(100),
        emergencyContact_phone VARCHAR(20),
        rating DECIMAL(3,2) DEFAULT 0,
        totalSales DECIMAL(12,2) DEFAULT 0,
        totalCommissionEarned DECIMAL(12,2) DEFAULT 0,
        savedPaymentMethods JSON,
        defaultShippingAddress JSON,
        notificationPreferences JSON,
        privacySettings JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(20) NOT NULL,
        alternatePhone VARCHAR(20),
        companyName VARCHAR(255),
        gstNumber VARCHAR(50),
        panNumber VARCHAR(50),
        client_id INT,
        fieldSalesOfficer_id INT,
        type ENUM('retail','wholesale','distributor','institutional') DEFAULT 'retail',
        tier ENUM('bronze','silver','gold','platinum') DEFAULT 'bronze',
        creditLimit DECIMAL(12,2) DEFAULT 0,
        creditUsed DECIMAL(12,2) DEFAULT 0,
        paymentTerms INT DEFAULT 0,
        status ENUM('active','inactive','blocked','lead') DEFAULT 'lead',
        source ENUM('walk_in','referral','online','cold_call','exhibition','other') DEFAULT 'walk_in',
        referredBy_id INT,
        internalNotes TEXT,
        tags JSON,
        totalOrders INT DEFAULT 0,
        totalSpent DECIMAL(12,2) DEFAULT 0,
        lastOrderDate DATETIME,
        lastContactDate DATETIME,
        customFields JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_client_status (client_id, status),
        INDEX idx_client_phone (client_id, phone),
        INDEX idx_fso_status (fieldSalesOfficer_id, status),
        FULLTEXT INDEX ft_customer_search (name, email, phone, companyName)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS customer_addresses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        type ENUM('billing','shipping','both','home','work') DEFAULT 'both',
        name VARCHAR(100),
        phone VARCHAR(20),
        email VARCHAR(255),
        addressLine1 VARCHAR(255),
        addressLine2 VARCHAR(255),
        city VARCHAR(100),
        state VARCHAR(100),
        postalCode VARCHAR(20),
        country VARCHAR(50),
        isDefault BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      ALTER TABLE customer_addresses MODIFY COLUMN type ENUM('billing','shipping','both','home','work') DEFAULT 'both'
    `);

    await conn.query(`ALTER TABLE customer_addresses ADD COLUMN addressLine1 VARCHAR(255)`).catch(() => {});
    await conn.query(`ALTER TABLE customer_addresses ADD COLUMN addressLine2 VARCHAR(255)`).catch(() => {});
    await conn.query(`ALTER TABLE customer_addresses ADD COLUMN postalCode VARCHAR(20)`).catch(() => {});
    await conn.query(`ALTER TABLE customer_addresses ADD COLUMN country VARCHAR(50)`).catch(() => {});
    await conn.query(`ALTER TABLE customer_addresses ADD COLUMN isDefault BOOLEAN DEFAULT FALSE`).catch(() => {});

    await conn.query(`
      CREATE TABLE IF NOT EXISTS customer_notes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        content TEXT,
        isInternal BOOLEAN DEFAULT FALSE,
        createdBy_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(150) UNIQUE,
        description VARCHAR(500),
        image_url VARCHAR(500),
        image_alt VARCHAR(255),
        icon VARCHAR(255),
        parent_id INT,
        ancestors JSON,
        isActive BOOLEAN DEFAULT TRUE,
        sortOrder INT DEFAULT 0,
        productCount INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_parent_sort (parent_id, sortOrder),
        INDEX idx_active_sort (isActive, sortOrder),
        FULLTEXT INDEX ft_category (name, description)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT NOT NULL,
        sku VARCHAR(100) NOT NULL UNIQUE,
        category VARCHAR(100) NOT NULL,
        subCategory VARCHAR(100),
        brand VARCHAR(100),
        price DECIMAL(12,2) NOT NULL,
        compareAtPrice DECIMAL(12,2),
        costPrice DECIMAL(12,2),
        stock INT DEFAULT 0,
        lowStockThreshold INT DEFAULT 10,
        trackInventory BOOLEAN DEFAULT TRUE,
        availableSizes JSON,
        availableColors JSON,
        variants JSON,
        images JSON,
        seoTitle VARCHAR(255),
        seoDescription TEXT,
        seoKeywords JSON,
        status ENUM('draft','active','inactive','archived') DEFAULT 'draft',
        isFeatured BOOLEAN DEFAULT FALSE,
        taxRate DECIMAL(5,2) DEFAULT 0,
        taxInclusive BOOLEAN DEFAULT FALSE,
        weight DECIMAL(8,2),
        dimensions_length DECIMAL(8,2),
        dimensions_width DECIMAL(8,2),
        dimensions_height DECIMAL(8,2),
        owner_id INT NOT NULL,
        tags JSON,
        options JSON,
        features JSON,
        approval_status ENUM('pending','approved','rejected') DEFAULT 'approved',
        approval_note TEXT,
        approved_by INT,
        approved_at TIMESTAMP NULL,
        totalSold INT DEFAULT 0,
        totalRevenue DECIMAL(12,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_owner_status (owner_id, status),
        INDEX idx_category_status (category, status),
        INDEX idx_approval_status (approval_status),
        FULLTEXT INDEX ft_product (name, description, sku)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS product_color_variants (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        name VARCHAR(100) NOT NULL,
        hexCode VARCHAR(10),
        isActive BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS product_variant_images (
        id INT AUTO_INCREMENT PRIMARY KEY,
        colorVariant_id INT NOT NULL,
        url VARCHAR(500) NOT NULL,
        alt VARCHAR(255) DEFAULT '',
        isPrimary BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (colorVariant_id) REFERENCES product_color_variants(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS product_variant_sizes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        colorVariant_id INT NOT NULL,
        name VARCHAR(50) NOT NULL,
        sku VARCHAR(100),
        price DECIMAL(12,2),
        compareAtPrice DECIMAL(12,2),
        stock INT DEFAULT 0,
        isActive BOOLEAN DEFAULT TRUE,
        FOREIGN KEY (colorVariant_id) REFERENCES product_color_variants(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        orderNumber VARCHAR(50) NOT NULL UNIQUE,
        client_id INT,
        customer_id INT NOT NULL,
        fieldSalesOfficer_id INT,
        subtotal DECIMAL(12,2) NOT NULL,
        discount DECIMAL(12,2) DEFAULT 0,
        discountType ENUM('percentage','fixed') DEFAULT 'fixed',
        taxAmount DECIMAL(12,2) DEFAULT 0,
        shippingCost DECIMAL(12,2) DEFAULT 0,
        total DECIMAL(12,2) NOT NULL,
        commission_rate DECIMAL(5,2),
        commission_amount DECIMAL(12,2),
        shippingAddress JSON,
        billingAddress JSON,
        status ENUM('draft','pending','confirmed','processing','packed','shipped','out_for_delivery','delivered','completed','cancelled','returned','refunded') DEFAULT 'draft',
        paymentStatus ENUM('pending','partial','paid','refunded','failed') DEFAULT 'pending',
        fulfillmentStatus ENUM('unfulfilled','partial','fulfilled','returned') DEFAULT 'unfulfilled',
        paymentMethod ENUM('cash','card','upi','bank_transfer','cheque','credit','cod','other','netbanking','cash_on_delivery'),
        paymentReference VARCHAR(255),
        paymentDetails JSON,
        paidAt DATETIME,
        orderDate DATETIME DEFAULT CURRENT_TIMESTAMP,
        expectedDeliveryDate DATETIME,
        deliveredAt DATETIME,
        cancelledAt DATETIME,
        cancelReason TEXT,
        shippingMethod VARCHAR(100),
        trackingNumber VARCHAR(255),
        trackingUrl VARCHAR(500),
        shippedAt DATETIME,
        notes TEXT,
        internalNotes TEXT,
        customerNotes TEXT,
        tags JSON,
        source ENUM('web','mobile','pos','phone','email','walk_in','other') DEFAULT 'web',
        returnReason TEXT,
        returnRequestedAt DATETIME,
        returnApprovedAt DATETIME,
        deliveryFee DECIMAL(12,2) DEFAULT 0,
        packagingFee DECIMAL(12,2) DEFAULT 0,
        couponDiscount DECIMAL(12,2) DEFAULT 0,
        couponCode VARCHAR(50),
        refundAmount DECIMAL(12,2),
        refundedAt DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_client_created (client_id, created_at),
        INDEX idx_customer_created (customer_id, created_at),
        INDEX idx_fso_created (fieldSalesOfficer_id, created_at),
        INDEX idx_status_created (status, created_at),
        INDEX idx_paymentStatus (paymentStatus)
      )
    `);

    await conn.query(`ALTER TABLE orders MODIFY COLUMN paymentMethod ENUM('cash','card','upi','bank_transfer','cheque','credit','cod','other','netbanking','cash_on_delivery')`).catch(() => {});

    const [orderCols] = await conn.query(`SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'`);
    const existingCols = new Set(orderCols.map(c => c.COLUMN_NAME));
    const ordersMigrations = [
      ['deliveryFee', 'ALTER TABLE orders ADD COLUMN deliveryFee DECIMAL(12,2) DEFAULT 0'],
      ['packagingFee', 'ALTER TABLE orders ADD COLUMN packagingFee DECIMAL(12,2) DEFAULT 0'],
      ['couponDiscount', 'ALTER TABLE orders ADD COLUMN couponDiscount DECIMAL(12,2) DEFAULT 0'],
      ['couponCode', 'ALTER TABLE orders ADD COLUMN couponCode VARCHAR(50)'],
      ['paymentDetails', 'ALTER TABLE orders ADD COLUMN paymentDetails JSON'],
    ];
    for (const [col, sql] of ordersMigrations) {
      if (!existingCols.has(col)) await conn.query(sql);
    }

    await conn.query(`
      UPDATE orders SET deliveredAt = updated_at WHERE status = 'delivered' AND deliveredAt IS NULL
    `).catch(() => {});

    await conn.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        variant JSON,
        name VARCHAR(255) NOT NULL,
        sku VARCHAR(100),
        price DECIMAL(12,2) NOT NULL,
        compareAtPrice DECIMAL(12,2),
        costPrice DECIMAL(12,2),
        quantity INT NOT NULL,
        discount DECIMAL(12,2) DEFAULT 0,
        taxRate DECIMAL(5,2) DEFAULT 0,
        taxAmount DECIMAL(12,2) DEFAULT 0,
        total DECIMAL(12,2) NOT NULL,
        fulfilledQuantity INT DEFAULT 0,
        returnedQuantity INT DEFAULT 0,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        INDEX idx_product (product_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        user_id INT NOT NULL,
        client_id INT NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'INR',
        method ENUM('razorpay','stripe','cash','bank_transfer','upi','cheque','other') NOT NULL,
        status ENUM('pending','processing','completed','failed','refunded','partially_refunded') DEFAULT 'pending',
        gateway ENUM('razorpay','stripe','manual') DEFAULT 'manual',
        gatewayOrderId VARCHAR(255),
        gatewayPaymentId VARCHAR(255),
        gatewaySignature VARCHAR(255),
        refundAmount DECIMAL(12,2) DEFAULT 0,
        refundReason TEXT,
        refundedAt DATETIME,
        metadata JSON,
        paidAt DATETIME,
        failedAt DATETIME,
        failureReason TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_order (order_id),
        INDEX idx_user_status (user_id, status),
        INDEX idx_client_created (client_id, created_at),
        INDEX idx_gatewayPaymentId (gatewayPaymentId)
      )
    `);

    await conn.query(`ALTER TABLE payments MODIFY COLUMN method ENUM('razorpay','stripe','cash','bank_transfer','upi','cheque','other','card','cash_on_delivery') NOT NULL`).catch(() => {});

    const [paymentCols] = await conn.query(`SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'payments'`);
    const paymentExistingCols = new Set(paymentCols.map(c => c.COLUMN_NAME));
    if (!paymentExistingCols.has('refundMethod')) {
      await conn.query(`ALTER TABLE payments ADD COLUMN refundMethod VARCHAR(50) DEFAULT 'original_payment_method'`).catch(() => {});
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS commissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        fieldSalesOfficer_id INT NOT NULL,
        client_id INT NOT NULL,
        order_id INT NOT NULL,
        customer_id INT NOT NULL,
        orderAmount DECIMAL(12,2) NOT NULL,
        commissionRate DECIMAL(5,2) NOT NULL,
        commissionAmount DECIMAL(12,2) NOT NULL,
        status ENUM('pending','approved','rejected','paid','cancelled') DEFAULT 'pending',
        approvedBy_id INT,
        approvedAt DATETIME,
        rejectionReason TEXT,
        paidBy_id INT,
        paidAt DATETIME,
        paymentReference VARCHAR(255),
        paymentMethod ENUM('bank_transfer','upi','cash','cheque','other'),
        period_year INT,
        period_month INT,
        period_week INT,
        notes TEXT,
        internalNotes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_fso_created (fieldSalesOfficer_id, created_at),
        INDEX idx_client_created (client_id, created_at),
        INDEX idx_order (order_id),
        INDEX idx_status_created (status, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        user_id INT NOT NULL,
        order_id INT,
        rating INT NOT NULL,
        title VARCHAR(100),
        comment TEXT NOT NULL,
        images JSON,
        isVerifiedPurchase BOOLEAN DEFAULT FALSE,
        isApproved BOOLEAN DEFAULT TRUE,
        helpfulCount INT DEFAULT 0,
        helpfulBy JSON,
        sellerReply JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE INDEX idx_product_user (product_id, user_id),
        INDEX idx_product_rating (product_id, rating),
        INDEX idx_user_created (user_id, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS carts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS cart_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        cart_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        variant_name VARCHAR(100),
        variant_value VARCHAR(100),
        price DECIMAL(12,2) NOT NULL,
        addedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS wishlist_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        cart_id INT NOT NULL,
        product_id INT NOT NULL,
        addedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS chats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        type ENUM('direct','group','support','order','customer') DEFAULT 'direct',
        client_id INT,
        fieldSalesOfficer_id INT,
        customer_id INT,
        order_id INT,
        title VARCHAR(255),
        description TEXT,
        status ENUM('active','closed','archived','pending') DEFAULT 'active',
        priority ENUM('low','medium','high','urgent') DEFAULT 'medium',
        lastMessage_content VARCHAR(255),
        lastMessage_sender_id INT,
        lastMessage_type VARCHAR(20),
        lastMessage_createdAt DATETIME,
        settings JSON,
        createdBy_id INT,
        tags JSON,
        assignedTo_id INT,
        closedBy_id INT,
        closedAt DATETIME,
        closeReason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_client_status (client_id, status),
        INDEX idx_fso_status (fieldSalesOfficer_id, status),
        INDEX idx_customer (customer_id),
        INDEX idx_order (order_id),
        INDEX idx_assigned_status (assignedTo_id, status),
        INDEX idx_updated (updated_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS chat_participants (
        id INT AUTO_INCREMENT PRIMARY KEY,
        chat_id INT NOT NULL,
        user_id INT NOT NULL,
        role ENUM('client','fso','admin','support'),
        joinedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        leftAt DATETIME,
        isActive BOOLEAN DEFAULT TRUE,
        unreadCount INT DEFAULT 0,
        lastReadAt DATETIME,
        FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
        INDEX idx_user (user_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        chat_id INT NOT NULL,
        sender_id INT NOT NULL,
        content TEXT NOT NULL,
        type ENUM('text','image','file','system','order','product') DEFAULT 'text',
        attachments JSON,
        replyTo_id INT,
        reference_type ENUM('order','product','customer'),
        reference_id INT,
        isEdited BOOLEAN DEFAULT FALSE,
        editedAt DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
        INDEX idx_chat_created (chat_id, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS chat_message_readBy (
        id INT AUTO_INCREMENT PRIMARY KEY,
        message_id INT NOT NULL,
        user_id INT NOT NULL,
        readAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE,
        UNIQUE INDEX idx_message_user (message_id, user_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        recipient_id INT NOT NULL,
        sender_id INT,
        type ENUM('order_placed','order_confirmed','order_shipped','order_delivered','order_cancelled','payment_received','payment_failed','refund_processed','commission_approved','commission_rejected','commission_paid','new_message','product_approved','product_rejected','return_approved','return_rejected','return_received','return_completed','product_tracking','order_tracking','review_posted','system','custom') NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        data JSON,
        isRead BOOLEAN DEFAULT FALSE,
        readAt DATETIME,
        link VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_recipient_read_created (recipient_id, isRead, created_at),
        INDEX idx_recipient_created (recipient_id, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS return_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        returnNumber VARCHAR(50) UNIQUE,
        order_id INT NOT NULL,
        customer_id INT NOT NULL,
        client_id INT,
        requestedBy_id INT NOT NULL,
        type ENUM('return','refund','exchange') DEFAULT 'return',
        status ENUM('pending','approved','rejected','return_shipped','return_received','refund_processed','completed','cancelled') DEFAULT 'pending',
        totalRefundAmount DECIMAL(12,2) DEFAULT 0,
        refundMethod ENUM('original','store_credit','bank_transfer') DEFAULT 'original',
        reason TEXT NOT NULL,
        additionalNotes TEXT,
        adminNotes TEXT,
        rejectionReason TEXT,
        returnTrackingNumber VARCHAR(255),
        returnShippingLabel VARCHAR(500),
        approvedAt DATETIME,
        rejectedAt DATETIME,
        returnShippedAt DATETIME,
        returnReceivedAt DATETIME,
        refundProcessedAt DATETIME,
        completedAt DATETIME,
        cancelledAt DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_order (order_id),
        INDEX idx_customer_status (customer_id, status),
        INDEX idx_client_status (client_id, status),
        INDEX idx_status_created (status, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS return_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        returnRequest_id INT NOT NULL,
        product_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        sku VARCHAR(100),
        quantity INT NOT NULL,
        price DECIMAL(12,2) NOT NULL,
        reason ENUM('defective','damaged','wrong_item','not_as_described','changed_mind','other') NOT NULL,
        description TEXT,
        \`condition\` ENUM('unopened','opened','used','damaged') DEFAULT 'unopened',
        FOREIGN KEY (returnRequest_id) REFERENCES return_requests(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS wallets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        balance_commission DECIMAL(12,2) DEFAULT 0,
        balance_bonus DECIMAL(12,2) DEFAULT 0,
        balance_cashback DECIMAL(12,2) DEFAULT 0,
        balance_referral DECIMAL(12,2) DEFAULT 0,
        totalEarned DECIMAL(12,2) DEFAULT 0,
        totalWithdrawn DECIMAL(12,2) DEFAULT 0,
        totalHeld DECIMAL(12,2) DEFAULT 0,
        status ENUM('active','frozen','closed') DEFAULT 'active',
        frozenReason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        wallet_id INT NOT NULL,
        user_id INT NOT NULL,
        type ENUM('credit','debit','hold','released') NOT NULL,
        walletType ENUM('commission','bonus','cashback','referral') NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        balance DECIMAL(12,2) NOT NULL,
        status ENUM('pending','completed','failed','cancelled') DEFAULT 'completed',
        reference_type ENUM('order','commission','incentive','referral','withdrawal','adjustment','campaign','manual'),
        reference_id INT,
        description TEXT,
        metadata JSON,
        processedBy_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_wallet_created (wallet_id, created_at),
        INDEX idx_user_type (user_id, type),
        INDEX idx_status (status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type ENUM('email','sms','whatsapp','push','combined') NOT NULL,
        status ENUM('draft','scheduled','running','paused','completed','cancelled') DEFAULT 'draft',
        audience_type ENUM('all','segment','custom') DEFAULT 'all',
        audience_filters JSON,
        audience_customRecipients JSON,
        audience_estimatedReach INT DEFAULT 0,
        content_subject VARCHAR(255),
        content_title VARCHAR(255),
        content_body TEXT NOT NULL,
        content_htmlBody TEXT,
        content_imageUrl VARCHAR(500),
        content_ctaText VARCHAR(100),
        content_ctaUrl VARCHAR(500),
        content_shortUrl VARCHAR(500),
        schedule_scheduledAt DATETIME,
        schedule_startedAt DATETIME,
        schedule_completedAt DATETIME,
        schedule_timezone VARCHAR(50) DEFAULT 'Asia/Kolkata',
        stats_sent INT DEFAULT 0,
        stats_delivered INT DEFAULT 0,
        stats_opened INT DEFAULT 0,
        stats_clicked INT DEFAULT 0,
        stats_bounced INT DEFAULT 0,
        stats_unsubscribed INT DEFAULT 0,
        stats_failed INT DEFAULT 0,
        offer_code VARCHAR(50),
        offer_discountType ENUM('percentage','fixed'),
        offer_discountValue DECIMAL(12,2),
        offer_minOrder DECIMAL(12,2),
        offer_maxDiscount DECIMAL(12,2),
        offer_validFrom DATETIME,
        offer_validUntil DATETIME,
        createdBy_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status_created (status, created_at),
        INDEX idx_type_status (type, status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS referrals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        referrer_id INT NOT NULL,
        referred_id INT NOT NULL UNIQUE,
        referralCode VARCHAR(50) NOT NULL,
        status ENUM('registered','verified','first_sale','bonus_paid','expired') DEFAULT 'registered',
        bonusAmount DECIMAL(12,2) DEFAULT 0,
        bonusPaidAt DATETIME,
        firstSaleAt DATETIME,
        firstSaleOrder_id INT,
        level INT DEFAULT 1,
        chain JSON,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_referrer (referrer_id),
        INDEX idx_referralCode (referralCode)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS workflows (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type ENUM('product_approval','commission','kyc','document_expiry','crm_followup','escalation','custom') NOT NULL,
        status ENUM('active','inactive') DEFAULT 'active',
        trigger_event VARCHAR(100) NOT NULL,
        trigger_conditions JSON,
        steps JSON,
        escalationMatrix JSON,
        createdBy_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        email VARCHAR(255),
        companyName VARCHAR(255),
        source ENUM('walk_in','referral','online','cold_call','exhibition','campaign','website','social_media','other') DEFAULT 'other',
        campaign_id INT,
        productCategory VARCHAR(100),
        state VARCHAR(100),
        district VARCHAR(100),
        city VARCHAR(100),
        pincode VARCHAR(10),
        industry VARCHAR(100),
        assignedTo_id INT,
        assignedBy_id INT,
        assignedAt DATETIME,
        client_id INT,
        territory_id INT,
        score INT DEFAULT 0,
        status ENUM('new','assigned','contacted','qualified','proposal','negotiation','converted','lost','dormant') DEFAULT 'new',
        priority ENUM('low','medium','high','urgent') DEFAULT 'medium',
        estimatedValue DECIMAL(12,2) DEFAULT 0,
        convertedValue DECIMAL(12,2) DEFAULT 0,
        convertedOrder_id INT,
        lostReason TEXT,
        notes JSON,
        followUpDate DATETIME,
        lastContactDate DATETIME,
        contactAttempts INT DEFAULT 0,
        tags JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_assigned_status (assignedTo_id, status),
        INDEX idx_client_status (client_id, status),
        INDEX idx_state_city (state, city),
        INDEX idx_score (score),
        INDEX idx_status_created (status, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS visits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        fieldSalesOfficer_id INT NOT NULL,
        customerName VARCHAR(255) NOT NULL,
        customerPhone VARCHAR(20) DEFAULT '',
        location VARCHAR(255) NOT NULL,
        visitType ENUM('sales','follow_up','delivery','support','new_prospect') DEFAULT 'sales',
        outcome ENUM('successful','partial','no_response','rescheduled','cancelled') DEFAULT 'successful',
        notes TEXT,
        orderAmount DECIMAL(12,2) DEFAULT 0,
        visitDate DATETIME DEFAULT CURRENT_TIMESTAMP,
        visitTime VARCHAR(20) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_fso_created (fieldSalesOfficer_id, created_at),
        INDEX idx_fso_date (fieldSalesOfficer_id, visitDate),
        INDEX idx_fso_type (fieldSalesOfficer_id, visitType)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS incentive_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type ENUM('monthly_bonus','quarterly_bonus','target_incentive','festival_incentive','referral_bonus','performance_bonus','streak_bonus') NOT NULL,
        status ENUM('active','inactive','expired') DEFAULT 'active',
        conditions JSON,
        reward_type ENUM('fixed','percentage','tiered'),
        reward_amount DECIMAL(12,2) DEFAULT 0,
        reward_percentage DECIMAL(5,2) DEFAULT 0,
        reward_tiers JSON,
        reward_walletType ENUM('bonus','commission','referral') DEFAULT 'bonus',
        period_startDate DATETIME,
        period_endDate DATETIME,
        period_recurring BOOLEAN DEFAULT FALSE,
        period_frequency ENUM('monthly','quarterly','yearly'),
        maxRecipients INT,
        currentRecipients INT DEFAULT 0,
        totalPayout DECIMAL(12,2) DEFAULT 0,
        createdBy_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type_status (type, status),
        INDEX idx_status_startDate (status, period_startDate)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS incentive_payouts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        rule_id INT NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        walletType ENUM('bonus','commission','referral') DEFAULT 'bonus',
        status ENUM('pending','approved','paid','rejected') DEFAULT 'pending',
        period_startDate DATETIME,
        period_endDate DATETIME,
        achievement_sales DECIMAL(12,2) DEFAULT 0,
        achievement_orders INT DEFAULT 0,
        achievement_commission DECIMAL(12,2) DEFAULT 0,
        achievement_targetPercentage DECIMAL(5,2) DEFAULT 0,
        approvedBy_id INT,
        approvedAt DATETIME,
        paidAt DATETIME,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_created (user_id, created_at),
        INDEX idx_rule_status (rule_id, status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS support_tickets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ticketNumber VARCHAR(50) UNIQUE,
        user_id INT NOT NULL,
        category ENUM('product','commission','payment','technical','verification','kyc','crm','complaint','general') NOT NULL,
        priority ENUM('low','medium','high','critical') DEFAULT 'medium',
        subject VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        status ENUM('open','in_progress','awaiting_response','resolved','closed') DEFAULT 'open',
        assignedTo_id INT,
        assignedAt DATETIME,
        order_id INT,
        product_id INT,
        attachments JSON,
        resolution TEXT,
        resolvedAt DATETIME,
        closedAt DATETIME,
        satisfaction INT,
        feedback TEXT,
        tags JSON,
        escalationLevel INT DEFAULT 0,
        slaDueAt DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_status (user_id, status),
        INDEX idx_assigned_status (assignedTo_id, status),
        INDEX idx_category_status (category, status),
        INDEX idx_priority_status (priority, status),
        INDEX idx_created (created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS support_ticket_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ticket_id INT NOT NULL,
        sender_id INT NOT NULL,
        content TEXT,
        attachments JSON,
        isInternal BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS cms_pages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        content TEXT NOT NULL,
        excerpt TEXT,
        type ENUM('page','blog','faq','help','training','terms','privacy','landing') DEFAULT 'page',
        category VARCHAR(100),
        tags JSON,
        featuredImage VARCHAR(500),
        author_id INT,
        status ENUM('draft','published','archived') DEFAULT 'draft',
        publishedAt DATETIME,
        sortOrder INT DEFAULT 0,
        metaTitle VARCHAR(255),
        metaDescription TEXT,
        views INT DEFAULT 0,
        helpful INT DEFAULT 0,
        notHelpful INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type_status (type, status),
        FULLTEXT INDEX ft_cms (title, content)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS product_tracking (
        id INT AUTO_INCREMENT PRIMARY KEY,
        entityType ENUM('product','order') NOT NULL,
        entityId INT NOT NULL,
        order_id INT,
        product_id INT,
        client_id INT,
        fieldSalesOfficer_id INT,
        customer_id INT,
        event VARCHAR(50) NOT NULL,
        status ENUM('info','success','warning','error') DEFAULT 'info',
        title VARCHAR(255) NOT NULL,
        description TEXT,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        location_country VARCHAR(50) DEFAULT 'India',
        metadata JSON,
        performedBy_id INT,
        performedByRole ENUM('super_admin','admin','client','field_sales_officer','customer','system'),
        trackingNumber VARCHAR(100),
        isPublic BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_entity_created (entityType, entityId, created_at),
        INDEX idx_order_created (order_id, created_at),
        INDEX idx_product_created (product_id, created_at),
        INDEX idx_client_created (client_id, created_at),
        INDEX idx_fso_created (fieldSalesOfficer_id, created_at),
        INDEX idx_event (event),
        INDEX idx_created (created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        action VARCHAR(100) NOT NULL,
        entity VARCHAR(100) NOT NULL,
        entityId INT,
        oldValue JSON,
        newValue JSON,
        ipAddress VARCHAR(50),
        userAgent TEXT,
        device VARCHAR(100),
        location VARCHAR(255),
        status ENUM('success','failure','warning') DEFAULT 'success',
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_created (user_id, created_at),
        INDEX idx_entity (entity, entityId),
        INDEX idx_action (action),
        INDEX idx_created (created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS approval_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        workflow_id INT NOT NULL,
        entity VARCHAR(100) NOT NULL,
        entityId INT NOT NULL,
        requestedBy_id INT NOT NULL,
        currentStep INT DEFAULT 0,
        status ENUM('pending','approved','rejected','escalated','cancelled') DEFAULT 'pending',
        steps JSON,
        comments TEXT,
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_workflow_status (workflow_id, status),
        INDEX idx_entity (entity, entityId),
        INDEX idx_assignee_status (status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS platform_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        siteName VARCHAR(255) DEFAULT 'Sales Connect Portal',
        siteDescription TEXT,
        logo VARCHAR(500),
        favicon VARCHAR(500),
        contactEmail VARCHAR(255),
        contactPhone VARCHAR(20),
        address TEXT,
        currency VARCHAR(10) DEFAULT 'INR',
        taxRate DECIMAL(5,2) DEFAULT 0,
        shippingCost DECIMAL(12,2) DEFAULT 0,
        freeShippingThreshold DECIMAL(12,2) DEFAULT 0,
        minOrderAmount DECIMAL(12,2) DEFAULT 0,
        maxOrderAmount DECIMAL(12,2) DEFAULT 100000,
        defaultCommissionRate DECIMAL(5,2) DEFAULT 5,
        minPayoutAmount DECIMAL(12,2) DEFAULT 100,
        payoutSchedule ENUM('weekly','biweekly','monthly') DEFAULT 'monthly',
        emailNotifications BOOLEAN DEFAULT TRUE,
        smsNotifications BOOLEAN DEFAULT FALSE,
        maintenanceMode BOOLEAN DEFAULT FALSE,
        maintenanceMessage TEXT,
        socialLinks JSON,
        paymentGateways JSON,
        updatedBy_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS withdrawal_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        wallet_id INT NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        method ENUM('bank_transfer','upi','wallet_transfer') NOT NULL,
        bankDetails JSON,
        upiId VARCHAR(100),
        status ENUM('pending','processing','completed','failed','cancelled') DEFAULT 'pending',
        transactionRef VARCHAR(255),
        processedAt DATETIME,
        processedBy_id INT,
        rejectionReason TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_status (user_id, status),
        INDEX idx_status_created (status, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS verifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        type ENUM('otp_phone','otp_email','gst','pan','cin','msme','iso','fssai','drug_license','trade_license','aadhaar','digital_signature','email','phone') NOT NULL,
        status ENUM('pending','submitted','verified','rejected','expired') DEFAULT 'pending',
        value VARCHAR(255),
        documentUrl VARCHAR(500),
        verifiedAt DATETIME,
        verifiedBy_id INT,
        rejectionReason TEXT,
        expiresAt DATETIME,
        attempts INT DEFAULT 0,
        maxAttempts INT DEFAULT 5,
        metadata JSON,
        otp VARCHAR(10),
        otpExpiry DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_type (user_id, type),
        INDEX idx_status (status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS achievements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        badge_id INT NOT NULL,
        earnedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE INDEX idx_user_badge (user_id, badge_id),
        INDEX idx_user_earned (user_id, earnedAt)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS badges (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        icon VARCHAR(255),
        category ENUM('sales','streak','referral','milestone','special') DEFAULT 'sales',
        tier ENUM('bronze','silver','gold','platinum') DEFAULT 'bronze',
        criteria_type ENUM('sales_count','sales_amount','streak_days','referral_count','order_count','commission_earned','visits_count','leads_converted'),
        criteria_value INT,
        criteria_period ENUM('daily','weekly','monthly','quarterly','yearly','all_time'),
        points INT DEFAULT 0,
        isActive BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS business_units (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        code VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        head_id INT,
        parentUnit_id INT,
        status ENUM('active','inactive','archived') DEFAULT 'active',
        budget DECIMAL(12,2) DEFAULT 0,
        targetRevenue DECIMAL(12,2) DEFAULT 0,
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_parentUnit (parentUnit_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS regional_offices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) NOT NULL UNIQUE,
        businessUnit_id INT NOT NULL,
        stateManager_id INT,
        address JSON,
        phone VARCHAR(20),
        email VARCHAR(255),
        states JSON,
        status ENUM('active','inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_businessUnit (businessUnit_id),
        INDEX idx_stateManager (stateManager_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS branches (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) NOT NULL UNIQUE,
        regionalOffice_id INT NOT NULL,
        territoryManager_id INT,
        address JSON,
        phone VARCHAR(20),
        email VARCHAR(255),
        districts JSON,
        pincodes JSON,
        status ENUM('active','inactive') DEFAULT 'active',
        location_type ENUM('Point') DEFAULT 'Point',
        location_coordinates JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_regionalOffice (regionalOffice_id),
        INDEX idx_territoryManager (territoryManager_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS territories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) NOT NULL UNIQUE,
        fieldSalesOfficer_id INT,
        regionalOffice_id INT,
        branch_id INT,
        states JSON,
        districts JSON,
        cities JSON,
        pincodes JSON,
        industries JSON,
        productCategories JSON,
        status ENUM('active','inactive','unassigned') DEFAULT 'unassigned',
        priority INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_fso (fieldSalesOfficer_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS leaderboards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        period ENUM('daily','weekly','monthly','quarterly','yearly') NOT NULL,
        periodStart DATETIME NOT NULL,
        periodEnd DATETIME NOT NULL,
        \`rank\` INT,
        score DECIMAL(12,2) DEFAULT 0,
        metrics_salesCount INT DEFAULT 0,
        metrics_salesAmount DECIMAL(12,2) DEFAULT 0,
        metrics_ordersCount INT DEFAULT 0,
        metrics_commissionEarned DECIMAL(12,2) DEFAULT 0,
        metrics_leadsConverted INT DEFAULT 0,
        metrics_visitsCompleted INT DEFAULT 0,
        metrics_streakDays INT DEFAULT 0,
        metrics_badgesEarned INT DEFAULT 0,
        level INT DEFAULT 1,
        xp INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_period_start_score (period, periodStart, score),
        INDEX idx_user_period_start (user_id, period, periodStart)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS missions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type ENUM('daily','weekly','monthly','special') DEFAULT 'daily',
        objective_type ENUM('complete_sales','make_visits','convert_leads','earn_commission','maintain_streak','refer_users','complete_orders'),
        objective_target INT,
        objective_metric VARCHAR(100),
        reward_xp INT DEFAULT 0,
        reward_badge_id INT,
        reward_walletBonus DECIMAL(12,2),
        startDate DATETIME,
        endDate DATETIME,
        isActive BOOLEAN DEFAULT TRUE,
        maxParticipants INT,
        currentParticipants INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS user_missions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        mission_id INT NOT NULL,
        progress INT DEFAULT 0,
        target INT NOT NULL,
        status ENUM('active','completed','failed','expired') DEFAULT 'active',
        completedAt DATETIME,
        rewarded BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_status (user_id, status),
        INDEX idx_mission_status (mission_id, status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS streaks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        currentStreak INT DEFAULT 0,
        longestStreak INT DEFAULT 0,
        lastActivityDate DATETIME,
        totalPoints INT DEFAULT 0,
        level INT DEFAULT 1,
        xp INT DEFAULT 0,
        xpToNextLevel INT DEFAULT 100,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS streak_activities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        streak_id INT NOT NULL,
        date DATETIME NOT NULL,
        type ENUM('visit','sale','login','order','lead') NOT NULL,
        points INT DEFAULT 1,
        FOREIGN KEY (streak_id) REFERENCES streaks(id) ON DELETE CASCADE
      )
    `);

    // Add reset password columns if they don't exist (for existing databases)
    try {
      await conn.query(`ALTER TABLE users ADD COLUMN resetPasswordToken VARCHAR(255) AFTER lastLogin`);
    } catch (e) { /* column already exists */ }
    try {
      await conn.query(`ALTER TABLE users ADD COLUMN resetPasswordExpire DATETIME AFTER resetPasswordToken`);
    } catch (e) { /* column already exists */ }

    // Add approval columns to products if they don't exist (for existing databases)
    try {
      await conn.query(`ALTER TABLE products ADD COLUMN approval_status ENUM('pending','approved','rejected') DEFAULT 'approved' AFTER options`);
    } catch (e) { /* column already exists */ }
    try {
      await conn.query(`ALTER TABLE products ADD COLUMN approval_note TEXT AFTER approval_status`);
    } catch (e) { /* column already exists */ }
    try {
      await conn.query(`ALTER TABLE products ADD COLUMN approved_by INT AFTER approval_note`);
    } catch (e) { /* column already exists */ }
    try {
      await conn.query(`ALTER TABLE products ADD COLUMN approved_at TIMESTAMP NULL AFTER approved_by`);
    } catch (e) { /* column already exists */ }
    try {
      await conn.query(`ALTER TABLE products ADD COLUMN features JSON AFTER options`);
    } catch (e) { /* column already exists */ }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS payment_data (
        id INT AUTO_INCREMENT PRIMARY KEY,
        owner_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        brand VARCHAR(100),
        category VARCHAR(100),
        price DECIMAL(12,2) NOT NULL,
        originalPrice DECIMAL(12,2),
        discount DECIMAL(12,2) DEFAULT 0,
        rating DECIMAL(3,2) DEFAULT 0,
        reviews INT DEFAULT 0,
        image VARCHAR(500),
        images JSON,
        inStock BOOLEAN DEFAULT TRUE,
        description TEXT,
        features JSON,
        colors JSON,
        options JSON,
        status VARCHAR(50) DEFAULT 'completed',
        paymentMethod VARCHAR(50),
        transactionId VARCHAR(255),
        amountPaid DECIMAL(12,2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_owner_created (owner_id, created_at),
        INDEX idx_owner_status (owner_id, status),
        FULLTEXT INDEX ft_payment_data (name, brand, category)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS orders_data (
        id INT AUTO_INCREMENT PRIMARY KEY,
        owner_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        brand VARCHAR(100),
        category VARCHAR(100),
        price DECIMAL(12,2) NOT NULL,
        originalPrice DECIMAL(12,2),
        discount DECIMAL(12,2) DEFAULT 0,
        rating DECIMAL(3,2) DEFAULT 0,
        reviews INT DEFAULT 0,
        image VARCHAR(500),
        images JSON,
        inStock BOOLEAN DEFAULT TRUE,
        description TEXT,
        features JSON,
        colors JSON,
        options JSON,
        orderNumber VARCHAR(50),
        orderStatus VARCHAR(50) DEFAULT 'pending',
        paymentStatus VARCHAR(50) DEFAULT 'pending',
        quantity INT DEFAULT 1,
        customerName VARCHAR(100),
        customerPhone VARCHAR(20),
        shippingAddress JSON,
        trackingNumber VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_owner_created (owner_id, created_at),
        INDEX idx_owner_status (owner_id, orderStatus),
        FULLTEXT INDEX ft_orders_data (name, brand, category, orderNumber)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS sellers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        business_name VARCHAR(255) NOT NULL,
        owner_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        gst_number VARCHAR(20),
        pan_number VARCHAR(20),
        address_line1 VARCHAR(255),
        address_line2 VARCHAR(255),
        city VARCHAR(100),
        state VARCHAR(100),
        postal_code VARCHAR(10),
        country VARCHAR(50) DEFAULT 'India',
        rating DECIMAL(3,2) DEFAULT 0,
        total_products INT DEFAULT 0,
        is_verified BOOLEAN DEFAULT FALSE,
        status ENUM('active','inactive','suspended') DEFAULT 'active',
        company_logo VARCHAR(500),
        business_registration_number VARCHAR(100),
        business_category VARCHAR(100),
        website VARCHAR(255),
        business_description TEXT,
        bank_account_number VARCHAR(50),
        bank_ifsc VARCHAR(20),
        bank_holder_name VARCHAR(255),
        bank_name VARCHAR(100),
        upi_id VARCHAR(100),
        profile_status ENUM('pending','approved','rejected') DEFAULT 'pending',
        profile_rejection_reason TEXT,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user (user_id),
        INDEX idx_status (status),
        INDEX idx_verified (is_verified),
        INDEX idx_profile_status (profile_status),
        FULLTEXT INDEX ft_sellers (business_name, owner_name, email)
      )
    `);

    const sellerCols = [
      ['company_logo', 'VARCHAR(500)'],
      ['business_registration_number', 'VARCHAR(100)'],
      ['business_category', 'VARCHAR(100)'],
      ['website', 'VARCHAR(255)'],
      ['business_description', 'TEXT'],
      ['bank_account_number', 'VARCHAR(50)'],
      ['bank_ifsc', 'VARCHAR(20)'],
      ['bank_holder_name', 'VARCHAR(255)'],
      ['bank_name', 'VARCHAR(100)'],
      ['upi_id', 'VARCHAR(100)'],
      ['profile_status', "ENUM('pending','approved','rejected') DEFAULT 'pending'"],
      ['profile_rejection_reason', 'TEXT'],
      ['approved_at', 'TIMESTAMP NULL'],
    ];
    for (const [col, def] of sellerCols) {
      await conn.query(`ALTER TABLE sellers ADD COLUMN ${col} ${def}`).catch(() => {});
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS refunds (
        id INT AUTO_INCREMENT PRIMARY KEY,
        return_request_id INT NOT NULL,
        order_id INT NOT NULL,
        customer_id INT NOT NULL,
        refund_amount DECIMAL(12,2) NOT NULL,
        refund_method ENUM('original_payment_method','bank_transfer','wallet','store_credit') DEFAULT 'original_payment_method',
        bank_holder_name VARCHAR(255),
        bank_account_number VARCHAR(50),
        bank_ifsc VARCHAR(20),
        bank_name VARCHAR(100),
        transaction_id VARCHAR(100),
        refund_status ENUM('pending','processing','completed','failed','cancelled') DEFAULT 'pending',
        refund_reason TEXT,
        processed_by INT,
        processed_at DATETIME,
        expected_refund_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_return (return_request_id),
        INDEX idx_order (order_id),
        INDEX idx_customer (customer_id),
        INDEX idx_status (refund_status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS return_policies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        is_return_available BOOLEAN DEFAULT TRUE,
        return_window_days INT DEFAULT 7,
        replacement_available BOOLEAN DEFAULT TRUE,
        exchange_available BOOLEAN DEFAULT TRUE,
        pickup_available BOOLEAN DEFAULT TRUE,
        refundable BOOLEAN DEFAULT TRUE,
        return_conditions JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE INDEX idx_product (product_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS exchanges (
        id INT AUTO_INCREMENT PRIMARY KEY,
        return_request_id INT NOT NULL,
        old_product_id INT NOT NULL,
        new_product_id INT NOT NULL,
        exchange_reason TEXT,
        additional_amount DECIMAL(12,2) DEFAULT 0,
        exchange_status ENUM('pending','approved','shipped','delivered','cancelled') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_return (return_request_id),
        INDEX idx_old_product (old_product_id),
        INDEX idx_new_product (new_product_id),
        INDEX idx_status (exchange_status)
      )
    `);

    console.log('[DB] All tables created/verified');
  } catch (error) {
    console.error('[DB] Error creating tables:', error.message);
    throw error;
  } finally {
    conn.release();
  }
};

module.exports = { connectDB, getPool };
