const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Order = require('../../../models/Order');
const Product = require('../../../models/Product');
const Customer = require('../../../models/Customer');
const Commission = require('../../../models/Commission');
const Lead = require('../../../models/Lead');
const Leaderboard = require('../../../models/Leaderboard');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

// ============================================================
// HELPER: Build date match filter from query params
// ============================================================
const buildDateFilter = (startDate, endDate) => {
  const match = {};
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      match.createdAt.$lte = end;
    }
  }
  return match;
};

// ============================================================
// SALES BY PRODUCT
// ============================================================
exports.salesByProduct = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, limit = 20, page = 1 } = req.query;
  const pool = getPool();

  const conditions = ["o.status NOT IN ('cancelled', 'draft', 'refunded')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [data] = await pool.query(
    `SELECT oi.product as _id, oi.name as productName,
            SUM(oi.quantity) as totalQuantity,
            SUM(oi.price * oi.quantity) as totalRevenue,
            AVG(oi.price) as avgPrice,
            COUNT(DISTINCT o.id) as orderCount
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     ${whereClause}
     GROUP BY oi.product, oi.name
     ORDER BY totalRevenue DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const [countResult] = await pool.query(
    `SELECT COUNT(DISTINCT oi.product) as count
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     ${whereClause}`,
    params
  );
  const total = countResult[0]?.count || 0;

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

exports.salesByCompany = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, limit = 20, page = 1 } = req.query;
  const pool = getPool();

  const conditions = ["o.client IS NOT NULL", "o.status NOT IN ('cancelled', 'draft', 'refunded')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [data] = await pool.query(
    `SELECT o.client as _id,
            COUNT(*) as totalOrders,
            SUM(o.total) as totalRevenue,
            AVG(o.total) as avgOrderValue,
            IFNULL(SUM(o.discount), 0) as totalDiscount,
            IFNULL(SUM(o.tax_amount), 0) as totalTax,
            COUNT(DISTINCT o.customer) as uniqueCustomers,
            u.name as clientName,
            u.email as clientEmail,
            u.company_name as companyName
     FROM orders o
     LEFT JOIN users u ON o.client = u.id
     ${whereClause}
     GROUP BY o.client, u.name, u.email, u.company_name
     ORDER BY totalRevenue DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const [countResult] = await pool.query(
    `SELECT COUNT(DISTINCT o.client) as count FROM orders o ${whereClause}`,
    params
  );
  const total = countResult[0]?.count || 0;

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

exports.salesByOfficer = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, limit = 20, page = 1 } = req.query;
  const pool = getPool();

  const conditions = ["o.field_sales_officer IS NOT NULL", "o.status NOT IN ('cancelled', 'draft', 'refunded')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [data] = await pool.query(
    `SELECT o.field_sales_officer as _id,
            COUNT(*) as totalOrders,
            SUM(o.total) as totalRevenue,
            AVG(o.total) as avgOrderValue,
            IFNULL(SUM(o.commission_amount), 0) as totalCommission,
            COUNT(DISTINCT o.customer) as uniqueCustomerCount,
            u.name as officerName,
            u.email as officerEmail,
            u.employee_id as employeeId
     FROM orders o
     LEFT JOIN users u ON o.field_sales_officer = u.id
     ${whereClause}
     GROUP BY o.field_sales_officer, u.name, u.email, u.employee_id
     ORDER BY totalRevenue DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const [countResult] = await pool.query(
    `SELECT COUNT(DISTINCT o.field_sales_officer) as count FROM orders o ${whereClause}`,
    params
  );
  const total = countResult[0]?.count || 0;

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

exports.salesByState = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const pool = getPool();

  const conditions = ["o.status NOT IN ('cancelled', 'draft', 'refunded')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [data] = await pool.query(
    `SELECT IFNULL(o.shipping_address_state, o.billing_address_state) as _id,
            COUNT(*) as totalOrders,
            SUM(o.total) as totalRevenue,
            AVG(o.total) as avgOrderValue,
            COUNT(DISTINCT o.customer) as uniqueCustomerCount
     FROM orders o
     ${whereClause}
       AND IFNULL(o.shipping_address_state, o.billing_address_state) IS NOT NULL
       AND IFNULL(o.shipping_address_state, o.billing_address_state) != ''
     GROUP BY _id
     ORDER BY totalRevenue DESC`,
    params
  );

  const grandTotal = data.reduce((sum, d) => sum + d.totalRevenue, 0);

  res.status(200).json({
    success: true,
    count: data.length,
    grandTotal,
    data,
  });
});

exports.revenueByMonth = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, months = 12 } = req.query;
  const pool = getPool();

  const conditions = ["o.status NOT IN ('cancelled', 'draft')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  else {
    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth() - parseInt(months, 10) + 1, 1);
    conditions.push('o.created_at >= ?'); params.push(defaultStart);
  }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [data] = await pool.query(
    `SELECT YEAR(o.created_at) as year, MONTH(o.created_at) as month,
            SUM(o.total) as totalRevenue,
            COUNT(*) as totalOrders,
            AVG(o.total) as avgOrderValue,
            IFNULL(SUM(o.tax_amount), 0) as totalTax,
            IFNULL(SUM(o.discount), 0) as totalDiscount,
            IFNULL(SUM(o.shipping_cost), 0) as totalShipping
     FROM orders o
     ${whereClause}
     GROUP BY YEAR(o.created_at), MONTH(o.created_at)
     ORDER BY year ASC, month ASC`,
    params
  );

  const monthlyTrend = data.map((d, idx) => {
    const prevRevenue = idx > 0 ? data[idx - 1].totalRevenue : 0;
    const growth = prevRevenue > 0
      ? Math.round(((d.totalRevenue - prevRevenue) / prevRevenue) * 100 * 100) / 100
      : 0;
    return { ...d, growth };
  });

  const totalRevenue = data.reduce((sum, d) => sum + d.totalRevenue, 0);
  const totalOrders = data.reduce((sum, d) => sum + d.totalOrders, 0);

  res.status(200).json({
    success: true,
    summary: {
      totalRevenue,
      totalOrders,
      avgMonthlyRevenue: data.length > 0 ? Math.round(totalRevenue / data.length) : 0,
    },
    data: monthlyTrend,
  });
});

exports.commissionByProduct = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, limit = 20, page = 1 } = req.query;
  const pool = getPool();

  const conditions = ["c.status IN ('approved', 'paid')"];
  const params = [];
  if (startDate) { conditions.push('c.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('c.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [data] = await pool.query(
    `SELECT oi.product as _id, oi.name as productName,
            SUM(c.commission_amount) as totalCommission,
            SUM(c.order_amount) as totalOrderAmount,
            COUNT(*) as commissionCount,
            AVG(c.commission_amount) as avgCommission
     FROM commissions c
     JOIN orders o ON c.order = o.id
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     ${whereClause}
     GROUP BY oi.product, oi.name
     ORDER BY totalCommission DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const [countResult] = await pool.query(
    `SELECT COUNT(DISTINCT oi.product) as count
     FROM commissions c
     JOIN orders o ON c.order = o.id
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     ${whereClause}`,
    params
  );
  const total = countResult[0]?.count || 0;

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

exports.profitAnalysis = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, months = 12 } = req.query;
  const pool = getPool();

  const conditions = ["o.status NOT IN ('cancelled', 'draft', 'refunded')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  else {
    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth() - parseInt(months, 10) + 1, 1);
    conditions.push('o.created_at >= ?'); params.push(defaultStart);
  }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [data] = await pool.query(
    `SELECT YEAR(o.created_at) as year, MONTH(o.created_at) as month,
            SUM(oi.price * oi.quantity) as totalRevenue,
            SUM(IFNULL(oi.cost_price, IFNULL(p.cost_price, 0)) * oi.quantity) as totalCost,
            IFNULL(SUM(o.commission_amount), 0) as totalCommission,
            IFNULL(SUM(o.tax_amount), 0) as totalTax,
            IFNULL(SUM(o.discount), 0) as totalDiscount,
            COUNT(DISTINCT o.id) as orderCount
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price',
       cost_price DECIMAL(10,2) PATH '$.costPrice'
     )) oi
     LEFT JOIN products p ON oi.product = p.id
     ${whereClause}
     GROUP BY YEAR(o.created_at), MONTH(o.created_at)
     ORDER BY year ASC, month ASC`,
    params
  );

  const enriched = data.map(d => {
    const grossProfit = d.totalRevenue - d.totalCost;
    const netProfit = grossProfit - d.totalCommission;
    const profitMargin = d.totalRevenue > 0 ? Math.round((grossProfit / d.totalRevenue) * 100 * 100) / 100 : 0;
    return { ...d, grossProfit, netProfit, profitMargin };
  });

  const totals = enriched.reduce(
    (acc, d) => ({
      totalRevenue: acc.totalRevenue + d.totalRevenue,
      totalCost: acc.totalCost + d.totalCost,
      grossProfit: acc.grossProfit + d.grossProfit,
      netProfit: acc.netProfit + d.netProfit,
      totalCommission: acc.totalCommission + d.totalCommission,
      totalDiscount: acc.totalDiscount + d.totalDiscount,
      totalTax: acc.totalTax + d.totalTax,
      orderCount: acc.orderCount + d.orderCount,
    }),
    { totalRevenue: 0, totalCost: 0, grossProfit: 0, netProfit: 0, totalCommission: 0, totalDiscount: 0, totalTax: 0, orderCount: 0 }
  );

  totals.profitMargin = totals.totalRevenue > 0
    ? Math.round((totals.grossProfit / totals.totalRevenue) * 100 * 100) / 100
    : 0;

  res.status(200).json({
    success: true,
    summary: totals,
    data: enriched,
  });
});

exports.repeatCustomers = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, minOrders = 2, page = 1, limit = 20 } = req.query;
  const pool = getPool();

  const conditions = ["o.status NOT IN ('cancelled', 'draft')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [data] = await pool.query(
    `SELECT o.customer as _id,
            COUNT(*) as orderCount,
            SUM(o.total) as totalSpent,
            AVG(o.total) as avgOrderValue,
            MIN(o.created_at) as firstOrder,
            MAX(o.created_at) as lastOrder,
            c.name, c.email, c.phone, c.company_name as companyName, c.type, c.tier
     FROM orders o
     LEFT JOIN customers c ON o.customer = c.id
     ${whereClause}
     GROUP BY o.customer, c.name, c.email, c.phone, c.company_name, c.type, c.tier
     HAVING orderCount >= ?
     ORDER BY orderCount DESC
     LIMIT ? OFFSET ?`,
    [...params, parseInt(minOrders, 10), limitNum, offset]
  );

  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM (
      SELECT o.customer
      FROM orders o
      ${whereClause}
      GROUP BY o.customer
      HAVING COUNT(*) >= ?
    ) sub`,
    [...params, parseInt(minOrders, 10)]
  );
  const total = countResult[0]?.count || 0;

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

exports.productTrends = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, months = 6, limit = 20 } = req.query;
  const pool = getPool();

  const conditions = ["o.status NOT IN ('cancelled', 'draft', 'refunded')"];
  const params = [];
  if (startDate) { conditions.push('o.created_at >= ?'); params.push(new Date(startDate)); }
  else {
    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth() - parseInt(months, 10) + 1, 1);
    conditions.push('o.created_at >= ?'); params.push(defaultStart);
  }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('o.created_at <= ?'); params.push(end); }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const limitNum = parseInt(limit, 10);

  const [rawData] = await pool.query(
    `SELECT oi.product as product_id, oi.name as productName,
            YEAR(o.created_at) as year, MONTH(o.created_at) as month,
            SUM(oi.quantity) as quantity,
            SUM(oi.price * oi.quantity) as revenue,
            COUNT(DISTINCT o.id) as orderCount
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     ${whereClause}
     GROUP BY oi.product, oi.name, YEAR(o.created_at), MONTH(o.created_at)
     ORDER BY revenue DESC`,
    params
  );

  const productMap = {};
  for (const row of rawData) {
    if (!productMap[row.product_id]) {
      productMap[row.product_id] = {
        _id: row.product_id,
        productName: row.productName,
        monthlyData: [],
        totalQuantity: 0,
        totalRevenue: 0,
      };
    }
    productMap[row.product_id].monthlyData.push({
      year: row.year, month: row.month,
      quantity: row.quantity, revenue: row.revenue, orderCount: row.orderCount,
    });
    productMap[row.product_id].totalQuantity += row.quantity;
    productMap[row.product_id].totalRevenue += row.revenue;
  }

  let data = Object.values(productMap)
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, limitNum)
    .map(product => {
      product.monthlyData.sort((a, b) => a.year - b.year || a.month - b.month);
      let trend = 'stable';
      if (product.monthlyData.length >= 2) {
        const last = product.monthlyData[product.monthlyData.length - 1].revenue;
        const prev = product.monthlyData[product.monthlyData.length - 2].revenue;
        if (last > prev * 1.1) trend = 'growing';
        else if (last < prev * 0.9) trend = 'declining';
      }
      return { ...product, trend };
    });

  res.status(200).json({
    success: true,
    count: data.length,
    data,
  });
});

exports.salesFunnel = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const pool = getPool();

  const conditions = [];
  const params = [];
  if (startDate) { conditions.push('created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('created_at <= ?'); params.push(end); }
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [statusData] = await pool.query(
    `SELECT status as _id,
            COUNT(*) as count,
            IFNULL(SUM(COALESCE(converted_value, estimated_value, 0)), 0) as totalValue,
            IFNULL(SUM(COALESCE(converted_value, 0)), 0) as convertedValue
     FROM leads ${whereClause}
     GROUP BY status`,
    params
  );

  const funnelStages = ['new', 'assigned', 'contacted', 'qualified', 'proposal', 'negotiation', 'converted', 'lost', 'dormant'];
  const statusMap = {};
  statusData.forEach(s => { statusMap[s._id] = s; });

  const funnel = funnelStages.map(stage => ({
    stage,
    count: statusMap[stage]?.count || 0,
    totalValue: statusMap[stage]?.totalValue || 0,
    convertedValue: statusMap[stage]?.convertedValue || 0,
  }));

  const totalLeads = funnel.reduce((sum, f) => sum + f.count, 0);
  const convertedLeads = statusMap.converted?.count || 0;
  const conversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100 * 100) / 100 : 0;

  const stageConversions = [];
  for (let i = 0; i < funnel.length - 1; i++) {
    const current = funnel[i].count;
    const nextCount = funnel[i + 1]?.count || 0;
    stageConversions.push({
      from: funnel[i].stage,
      to: funnel[i + 1]?.stage || 'end',
      rate: current > 0 ? Math.round((nextCount / current) * 100 * 100) / 100 : 0,
    });
  }

  const [sources] = await pool.query(
    `SELECT source as _id,
            COUNT(*) as count,
            SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) as converted,
            CASE WHEN COUNT(*) > 0 THEN ROUND(SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) ELSE 0 END as conversionRate
     FROM leads ${whereClause}
     GROUP BY source
     ORDER BY count DESC`,
    params
  );

  res.status(200).json({
    success: true,
    data: {
      funnel,
      summary: {
        totalLeads,
        convertedLeads,
        conversionRate,
        totalValue: funnel.reduce((sum, f) => sum + f.totalValue, 0),
      },
      stageConversions,
      sources,
    },
  });
});

exports.targetVsAchievement = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, userId, period = 'monthly' } = req.query;
  const pool = getPool();

  const conditions = [];
  const params = [];
  if (startDate) { conditions.push('l.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('l.created_at <= ?'); params.push(end); }
  if (userId) { conditions.push('l.user = ?'); params.push(userId); }
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [achieved] = await pool.query(
    `SELECT l.user as _id,
            u.name as userName,
            SUM(l.score) as totalScore,
            AVG(l.score) as avgScore,
            IFNULL(SUM(JSON_EXTRACT(l.metrics, '$.salesAmount')), 0) as totalSales,
            IFNULL(SUM(JSON_EXTRACT(l.metrics, '$.ordersCount')), 0) as totalOrders,
            IFNULL(SUM(JSON_EXTRACT(l.metrics, '$.commissionEarned')), 0) as totalCommission,
            IFNULL(SUM(JSON_EXTRACT(l.metrics, '$.leadsConverted')), 0) as totalLeads,
            COUNT(*) as periods
     FROM leaderboard l
     LEFT JOIN users u ON l.user = u.id
     ${whereClause}
     GROUP BY l.user, u.name`,
    params
  );

  const avgScore = achieved.length > 0
    ? achieved.reduce((sum, a) => sum + a.totalScore, 0) / achieved.length
    : 0;

  const enrichedData = achieved.map((a) => ({
    ...a,
    performance: avgScore > 0
      ? Math.round((a.totalScore / avgScore) * 100)
      : 0,
    status:
      a.totalScore >= avgScore * 1.2
        ? 'exceeding'
        : a.totalScore >= avgScore * 0.8
        ? 'on_track'
        : 'below_target',
  }));

  res.status(200).json({
    success: true,
    count: enrichedData.length,
    benchmark: {
      avgScore: Math.round(avgScore),
      targetScore: Math.round(avgScore),
    },
    data: enrichedData,
  });
});

// ============================================================
// EXPORT REPORT
// ============================================================
// @desc    Export report as CSV or JSON
// @route   GET /api/v1/reports/export
// @access  Private (Super Admin, Admin)
exports.exportReport = asyncHandler(async (req, res, next) => {
  const { type, format = 'json', startDate, endDate } = req.query;
  const pool = getPool();

  const conditions = [];
  const params = [];
  if (startDate) { conditions.push('t.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { const end = new Date(endDate); end.setHours(23, 59, 59, 999); conditions.push('t.created_at <= ?'); params.push(end); }

  let data = [];
  let tableName, selectClause, joinClause, extraConditions;

  switch (type) {
    case 'orders':
      tableName = 'orders t';
      selectClause = `t.*, cu.name as customer_name, cu.phone as customer_phone, cu.email as customer_email, cu.company_name as customer_company_name,
                       cl.name as client_name, cl.email as client_email, cl.company_name as client_company_name,
                       fso.name as fso_name, fso.email as fso_email, fso.employee_id as fso_employee_id`;
      joinClause = `LEFT JOIN customers cu ON t.customer = cu.id LEFT JOIN users cl ON t.client = cl.id LEFT JOIN users fso ON t.field_sales_officer = fso.id`;
      conditions.push("t.status != 'draft'");
      break;
    case 'products':
      tableName = 'products t';
      selectClause = `t.*, ow.name as owner_name, ow.email as owner_email, ow.company_name as owner_company_name`;
      joinClause = `LEFT JOIN users ow ON t.owner = ow.id`;
      break;
    case 'customers':
      tableName = 'customers t';
      selectClause = `t.*, cl.name as client_name, cl.email as client_email, cl.company_name as client_company_name,
                       fso.name as fso_name, fso.email as fso_email, fso.employee_id as fso_employee_id`;
      joinClause = `LEFT JOIN users cl ON t.client = cl.id LEFT JOIN users fso ON t.field_sales_officer = fso.id`;
      break;
    case 'commissions':
      tableName = 'commissions t';
      selectClause = `t.*, fso.name as fso_name, fso.email as fso_email, fso.employee_id as fso_employee_id,
                       cl.name as client_name, cl.email as client_email, cl.company_name as client_company_name,
                       o.order_number, o.total as order_total`;
      joinClause = `LEFT JOIN users fso ON t.field_sales_officer = fso.id LEFT JOIN users cl ON t.client = cl.id LEFT JOIN orders o ON t.order = o.id`;
      conditions.push("t.status IN ('approved', 'paid')");
      break;
    case 'leads':
      tableName = 'leads t';
      selectClause = `t.*, at.name as assigned_to_name, at.email as assigned_to_email,
                       cl.name as client_name, cl.email as client_email, cl.company_name as client_company_name`;
      joinClause = `LEFT JOIN users at ON t.assigned_to = at.id LEFT JOIN users cl ON t.client = cl.id`;
      break;
    default:
      return next(new ErrorResponse('Invalid report type. Use: orders, products, customers, commissions, leads', 400));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT ${selectClause} FROM ${tableName} ${joinClause} ${whereClause} ORDER BY t.created_at DESC`,
    params
  );
  data = rows;

  if (format === 'csv') {
    if (data.length === 0) {
      return res.status(200).json({ success: true, data: '', format: 'csv' });
    }

    const flatData = data.map((item) => {
      const flat = {};
      Object.keys(item).forEach((key) => {
        if (key === 'id') return;
        if (typeof item[key] === 'object' && item[key] !== null && !Array.isArray(item[key])) {
          Object.keys(item[key]).forEach((subKey) => {
            flat[`${key}.${subKey}`] = item[key][subKey];
          });
        } else if (Array.isArray(item[key])) {
          flat[key] = JSON.stringify(item[key]);
        } else {
          flat[key] = item[key];
        }
      });
      return flat;
    });

    const headers = [...new Set(flatData.flatMap((d) => Object.keys(d)))];
    const csvRows = [headers.join(',')];

    flatData.forEach((row) => {
      const values = headers.map((h) => {
        const val = row[h] !== undefined ? String(row[h]) : '';
        return val.includes(',') || val.includes('"') || val.includes('\n')
          ? `"${val.replace(/"/g, '""')}"`
          : val;
      });
      csvRows.push(values.join(','));
    });

    const csv = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.status(200).send(csv);
  }

  res.status(200).json({
    success: true,
    count: data.length,
    data,
  });
});

// ============================================================
// DASHBOARD SUMMARY
// ============================================================
// @desc    Combined dashboard metrics
// @route   GET /api/v1/reports/dashboard
// @access  Private (Super Admin, Admin)
exports.getDashboardSummary = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const isActive = "status NOT IN ('cancelled', 'draft')";

  const [[todayOrdersResult]] = await pool.query(
    `SELECT COUNT(*) as count FROM orders WHERE created_at >= ? AND ${isActive}`, [startOfDay]
  );
  const [[todayRevenueResult]] = await pool.query(
    `SELECT IFNULL(SUM(total), 0) as total FROM orders WHERE created_at >= ? AND ${isActive}`, [startOfDay]
  );
  const [[weekOrdersResult]] = await pool.query(
    `SELECT COUNT(*) as count FROM orders WHERE created_at >= ? AND ${isActive}`, [startOfWeek]
  );
  const [[weekRevenueResult]] = await pool.query(
    `SELECT IFNULL(SUM(total), 0) as total FROM orders WHERE created_at >= ? AND ${isActive}`, [startOfWeek]
  );
  const [[monthOrdersResult]] = await pool.query(
    `SELECT COUNT(*) as count FROM orders WHERE created_at >= ? AND ${isActive}`, [startOfMonth]
  );
  const [[monthRevenueResult]] = await pool.query(
    `SELECT IFNULL(SUM(total), 0) as total FROM orders WHERE created_at >= ? AND ${isActive}`, [startOfMonth]
  );
  const [[lastMonthOrdersResult]] = await pool.query(
    `SELECT COUNT(*) as count FROM orders WHERE created_at >= ? AND created_at < ? AND ${isActive}`, [startOfLastMonth, startOfMonth]
  );
  const [[lastMonthRevenueResult]] = await pool.query(
    `SELECT IFNULL(SUM(total), 0) as total FROM orders WHERE created_at >= ? AND created_at < ? AND ${isActive}`, [startOfLastMonth, startOfMonth]
  );
  const [[totalOrdersResult]] = await pool.query(
    `SELECT COUNT(*) as count FROM orders WHERE ${isActive}`
  );
  const [[totalRevenueResult]] = await pool.query(
    `SELECT IFNULL(SUM(total), 0) as total FROM orders WHERE ${isActive}`
  );
  const [[totalCustomersResult]] = await pool.query('SELECT COUNT(*) as count FROM customers');
  const [[totalProductsResult]] = await pool.query("SELECT COUNT(*) as count FROM products WHERE status = 'active'");
  const [[totalFSOsResult]] = await pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'field_sales_officer' AND is_active = 1");
  const [[totalLeadsResult]] = await pool.query('SELECT COUNT(*) as count FROM leads');
  const [[convertedLeadsResult]] = await pool.query("SELECT COUNT(*) as count FROM leads WHERE status = 'converted'");
  const [[pendingCommissionsResult]] = await pool.query("SELECT COUNT(*) as count FROM commissions WHERE status = 'pending'");

  const [recentOrders] = await pool.query(
    `SELECT o.*, cu.name as customer_name, cl.name as client_name
     FROM orders o
     LEFT JOIN customers cu ON o.customer = cu.id
     LEFT JOIN users cl ON o.client = cl.id
     WHERE ${isActive}
     ORDER BY o.created_at DESC LIMIT 5`
  );

  const [ordersByStatus] = await pool.query(
    `SELECT status as _id, COUNT(*) as count FROM orders WHERE ${isActive} GROUP BY status`
  );

  const [topProducts] = await pool.query(
    `SELECT oi.product as _id, oi.name as name,
            SUM(oi.price * oi.quantity) as revenue,
            SUM(oi.quantity) as quantity
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     WHERE o.created_at >= ? AND ${isActive}
     GROUP BY oi.product, oi.name
     ORDER BY revenue DESC LIMIT 5`,
    [startOfMonth]
  );

  const monthRev = monthRevenueResult?.total || 0;
  const lastMonthRev = lastMonthRevenueResult?.total || 0;
  const revenueGrowth = lastMonthRev > 0
    ? Math.round(((monthRev - lastMonthRev) / lastMonthRev) * 100 * 100) / 100
    : 0;

  res.status(200).json({
    success: true,
    data: {
      today: {
        orders: todayOrdersResult?.count || 0,
        revenue: todayRevenueResult?.total || 0,
      },
      thisWeek: {
        orders: weekOrdersResult?.count || 0,
        revenue: weekRevenueResult?.total || 0,
      },
      thisMonth: {
        orders: monthOrdersResult?.count || 0,
        revenue: monthRev,
        growth: revenueGrowth,
      },
      lastMonth: {
        orders: lastMonthOrdersResult?.count || 0,
        revenue: lastMonthRev,
      },
      allTime: {
        orders: totalOrdersResult?.count || 0,
        revenue: totalRevenueResult?.total || 0,
        customers: totalCustomersResult?.count || 0,
        products: totalProductsResult?.count || 0,
        fsoCount: totalFSOsResult?.count || 0,
      },
      leads: {
        total: totalLeadsResult?.count || 0,
        converted: convertedLeadsResult?.count || 0,
        conversionRate: (totalLeadsResult?.count || 0) > 0 ? Math.round(((convertedLeadsResult?.count || 0) / (totalLeadsResult?.count || 1)) * 100 * 100) / 100 : 0,
      },
      pendingCommissions: pendingCommissionsResult?.count || 0,
      recentOrders,
      ordersByStatus,
      topProducts,
    },
  });
});

// ============================================================
// AI DASHBOARD
// @desc    AI-powered insights: predictions, best/worst, fraud flags
// @route   GET /api/v1/reports/dashboard/ai
// @access  Private (Super Admin, Admin)
exports.getAIDashboard = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);
  const sixtyDaysAgo = new Date(now);
  sixtyDaysAgo.setDate(now.getDate() - 60);

  const isActive = "status NOT IN ('cancelled', 'draft', 'refunded')";
  const isActiveNoRefund = "status NOT IN ('cancelled', 'draft')";

  // ---- 1. Revenue Forecast (linear regression on last 6 months) ----
  const [monthlyRevenue] = await pool.query(
    `SELECT YEAR(created_at) as year, MONTH(created_at) as month,
            IFNULL(SUM(total), 0) as revenue,
            COUNT(*) as orders
     FROM orders
     WHERE created_at >= ? AND ${isActive}
     GROUP BY YEAR(created_at), MONTH(created_at)
     ORDER BY year ASC, month ASC`,
    [sixMonthsAgo]
  );

  let predictedRevenue = 0;
  let predictedOrders = 0;
  if (monthlyRevenue.length >= 2) {
    const revenues = monthlyRevenue.map(m => m.revenue);
    const ordersArr = monthlyRevenue.map(m => m.orders);
    const n = revenues.length;
    const xMean = (n - 1) / 2;
    const yMeanRev = revenues.reduce((a, b) => a + b, 0) / n;
    const yMeanOrd = ordersArr.reduce((a, b) => a + b, 0) / n;

    let numRev = 0, denRev = 0, numOrd = 0, denOrd = 0;
    for (let i = 0; i < n; i++) {
      numRev += (i - xMean) * (revenues[i] - yMeanRev);
      denRev += (i - xMean) ** 2;
      numOrd += (i - xMean) * (ordersArr[i] - yMeanOrd);
      denOrd += (i - xMean) ** 2;
    }

    const slopeRev = denRev !== 0 ? numRev / denRev : 0;
    predictedRevenue = Math.round(slopeRev * n + (yMeanRev - slopeRev * xMean));
    const slopeOrd = denOrd !== 0 ? numOrd / denOrd : 0;
    predictedOrders = Math.round(slopeOrd * n + (yMeanOrd - slopeOrd * xMean));
  }

  // ---- 2. Best & Worst Products (last 30 days) ----
  const bestProductsPromise = pool.query(
    `SELECT oi.product as _id, oi.name,
            IFNULL(SUM(oi.price * oi.quantity), 0) as revenue,
            IFNULL(SUM(oi.quantity), 0) as quantity,
            COUNT(DISTINCT o.id) as orderCount,
            IFNULL(SUM(oi.price * oi.quantity) / NULLIF(SUM(oi.quantity), 0), 0) as avgPrice
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     WHERE o.created_at >= ? AND ${isActive}
     GROUP BY oi.product, oi.name
     ORDER BY revenue DESC
     LIMIT 5`,
    [thirtyDaysAgo]
  );

  const worstProductsPromise = pool.query(
    `SELECT oi.product as _id, oi.name,
            IFNULL(SUM(oi.price * oi.quantity), 0) as revenue,
            IFNULL(SUM(oi.quantity), 0) as quantity,
            COUNT(DISTINCT o.id) as orderCount
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       name VARCHAR(255) PATH '$.name',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     WHERE o.created_at >= ? AND ${isActive}
     GROUP BY oi.product, oi.name
     ORDER BY revenue ASC
     LIMIT 5`,
    [thirtyDaysAgo]
  );

  // ---- 3. Fraud Flags ----
  const largeOrdersPromise = pool.query(
    `SELECT id, order_number as orderNumber, total, discount, discount_type as discountType,
            customer, field_sales_officer as fieldSalesOfficer, created_at as createdAt
     FROM orders
     WHERE created_at >= ? AND ${isActiveNoRefund}
     HAVING total > (
       SELECT IFNULL(SUM(oi_sub.price * oi_sub.quantity), 0) * 1.5
       FROM JSON_TABLE(items, '$[*]' COLUMNS (
         price DECIMAL(10,2) PATH '$.price',
         quantity INT PATH '$.quantity'
       )) oi_sub
     )
     ORDER BY total DESC
     LIMIT 10`,
    [thirtyDaysAgo]
  );

  const heavyDiscountsPromise = pool.query(
    `SELECT id, order_number as orderNumber, total, subtotal, discount, discount_type as discountType,
            field_sales_officer as fieldSalesOfficer, customer, created_at as createdAt,
            CASE
              WHEN discount_type = 'percentage' THEN discount
              WHEN subtotal > 0 THEN (discount / subtotal) * 100
              ELSE 0
            END as discountPercent
     FROM orders
     WHERE created_at >= ? AND ${isActiveNoRefund} AND discount > 0
     HAVING discountPercent > 30
     ORDER BY discountPercent DESC
     LIMIT 10`,
    [thirtyDaysAgo]
  );

  const repeatRefundsPromise = pool.query(
    `SELECT customer as _id, COUNT(*) as returnCount, IFNULL(SUM(total), 0) as totalReturned
     FROM orders
     WHERE created_at >= ? AND status = 'returned'
     GROUP BY customer
     HAVING returnCount >= 2
     ORDER BY returnCount DESC
     LIMIT 10`,
    [thirtyDaysAgo]
  );

  // ---- 4. Customer Churn Risk ----
  const inactiveCustomersPromise = pool.query(
    `SELECT name, email, phone, last_order_date as lastOrderDate,
            IFNULL(total_orders, 0) as totalOrders, IFNULL(total_spent, 0) as totalSpent
     FROM customers
     WHERE last_order_date <= ? AND status = 'active' AND IFNULL(total_orders, 0) > 0
     ORDER BY total_spent DESC
     LIMIT 10`,
    [sixtyDaysAgo]
  );

  const atRiskCustomersPromise = pool.query(
    `SELECT name, email, phone, last_order_date as lastOrderDate,
            IFNULL(total_orders, 0) as totalOrders, IFNULL(total_spent, 0) as totalSpent
     FROM customers
     WHERE last_order_date >= ? AND last_order_date <= ? AND status = 'active' AND IFNULL(total_orders, 0) > 1
     ORDER BY total_spent DESC
     LIMIT 10`,
    [thirtyDaysAgo, sixtyDaysAgo]
  );

  // ---- 5. FSO Performance Score ----
  const fsoPerformancePromise = pool.query(
    `SELECT o.field_sales_officer as _id, u.name, u.email,
            IFNULL(SUM(o.total), 0) as totalRevenue,
            COUNT(o.id) as orderCount,
            IFNULL(AVG(o.total), 0) as avgOrderValue
     FROM orders o
     LEFT JOIN users u ON o.field_sales_officer = u.id
     WHERE o.created_at >= ? AND o.field_sales_officer IS NOT NULL AND ${isActiveNoRefund}
     GROUP BY o.field_sales_officer, u.name, u.email
     ORDER BY totalRevenue DESC
     LIMIT 10`,
    [thirtyDaysAgo]
  );

  // ---- 6. Demand Forecast by Category ----
  const demandForecastPromise = pool.query(
    `SELECT IFNULL(p.category, 'Unknown') as category,
            YEAR(o.created_at) as year, MONTH(o.created_at) as month,
            IFNULL(SUM(oi.quantity), 0) as quantity,
            IFNULL(SUM(oi.price * oi.quantity), 0) as revenue
     FROM orders o
     JOIN JSON_TABLE(o.items, '$[*]' COLUMNS (
       product INT PATH '$.product',
       quantity INT PATH '$.quantity',
       price DECIMAL(10,2) PATH '$.price'
     )) oi
     LEFT JOIN products p ON oi.product = p.id
     WHERE o.created_at >= ? AND ${isActive}
     GROUP BY p.category, YEAR(o.created_at), MONTH(o.created_at)
     ORDER BY category ASC, year ASC, month ASC`,
    [sixMonthsAgo]
  );

  const [
    [bestProducts],
    [worstProducts],
    [largeOrders],
    [heavyDiscounts],
    [repeatRefunds],
    [inactiveCustomers],
    [atRiskCustomers],
    [fsoPerformance],
    [demandForecastRaw],
  ] = await Promise.all([
    bestProductsPromise,
    worstProductsPromise,
    largeOrdersPromise,
    heavyDiscountsPromise,
    repeatRefundsPromise,
    inactiveCustomersPromise,
    atRiskCustomersPromise,
    fsoPerformancePromise,
    demandForecastPromise,
  ]);

  // Group demand forecast by category
  const demandForecastMap = {};
  for (const row of demandForecastRaw) {
    if (!demandForecastMap[row.category]) {
      demandForecastMap[row.category] = { _id: row.category, monthlyData: [], totalQuantity: 0 };
    }
    demandForecastMap[row.category].monthlyData.push({
      year: row.year, month: row.month, quantity: row.quantity, revenue: row.revenue,
    });
    demandForecastMap[row.category].totalQuantity += row.quantity;
  }

  const demandForecast = Object.values(demandForecastMap)
    .sort((a, b) => b.totalQuantity - a.totalQuantity)
    .slice(0, 10)
    .map(cat => {
      const monthly = cat.monthlyData || [];
      let trend = 'stable';
      if (monthly.length >= 2) {
        const last = monthly[monthly.length - 1].quantity;
        const prev = monthly[monthly.length - 2].quantity;
        if (last > prev * 1.15) trend = 'growing';
        else if (last < prev * 0.85) trend = 'declining';
      }
      return { ...cat, trend };
    });

  res.status(200).json({
    success: true,
    data: {
      predictions: {
        nextMonthRevenue: predictedRevenue,
        nextMonthOrders: predictedOrders,
        basedOn: `${monthlyRevenue.length} months of data`,
      },
      bestProducts,
      worstProducts,
      fraudFlags: {
        largeOrders,
        heavyDiscounts,
        repeatRefunds,
      },
      customerChurn: {
        inactive: inactiveCustomers,
        atRisk: atRiskCustomers,
      },
      fsoPerformance,
      demandForecast,
    },
  });
});
