const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const IncentiveRule = require('../../../models/IncentiveRule');
const IncentivePayout = require('../../../models/IncentivePayout');
const Wallet = require('../../../models/Wallet');
const { getPool } = require('../../../config/db');

const parseSort = (sort) => {
  if (!sort) return 'created_at DESC';
  const dir = sort.startsWith('-') ? 'DESC' : 'ASC';
  const field = sort.startsWith('-') ? sort.slice(1) : sort;
  const colMap = { createdAt: 'created_at', created_at: 'created_at' };
  return `${colMap[field] || field} ${dir}`;
};

// @desc    Create a new incentive rule
// @route   POST /api/v1/incentives/rules
// @access  Private (Super Admin, Admin)
exports.createRule = asyncHandler(async (req, res, next) => {
  const {
    name, description, type, conditions, reward, period,
    maxRecipients, status
  } = req.body;

  if (!name || !type) {
    return next(new ErrorResponse('Name and type are required', 400));
  }

  const rule = await IncentiveRule.create({
    name,
    description,
    type,
    conditions: conditions ? JSON.stringify(conditions) : null,
    reward_type: reward?.type || null,
    reward_amount: reward?.amount || 0,
    reward_percentage: reward?.percentage || 0,
    reward_tiers: reward?.tiers ? JSON.stringify(reward.tiers) : null,
    reward_walletType: reward?.walletType || 'bonus',
    period_startDate: period?.startDate || null,
    period_endDate: period?.endDate || null,
    period_recurring: period?.recurring || false,
    period_frequency: period?.frequency || null,
    maxRecipients: maxRecipients || null,
    currentRecipients: 0,
    totalPayout: 0,
    status: status || 'active',
    createdBy_id: req.user.id,
  });

  res.status(201).json({ success: true, data: rule });
});

// @desc    Get all incentive rules
// @route   GET /api/v1/incentives/rules
// @access  Private (Super Admin, Admin)
exports.getAllRules = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, type, search, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = parseSort(sort);

  const conditions = [];
  const params = [];

  if (status) { conditions.push('r.status = ?'); params.push(status); }
  if (type) { conditions.push('r.type = ?'); params.push(type); }
  if (search) {
    conditions.push('(r.name LIKE ? OR r.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countParams = [...params];
  const [countRows] = await pool.query(
    `SELECT COUNT(*) as count FROM incentive_rules r ${where}`,
    countParams
  );
  const total = countRows[0].count;

  params.push(limitNum, offset);
  const [rules] = await pool.query(
    `SELECT r.*, u.name AS creator_name, u.email AS creator_email
     FROM incentive_rules r
     LEFT JOIN users u ON u.id = r.createdBy_id
     ${where}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    params
  );

  res.status(200).json({
    success: true,
    count: rules.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: rules,
  });
});

// @desc    Get single incentive rule
// @route   GET /api/v1/incentives/rules/:id
// @access  Private (Super Admin, Admin)
exports.getRuleById = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT r.*, u.name AS creator_name, u.email AS creator_email
     FROM incentive_rules r
     LEFT JOIN users u ON u.id = r.createdBy_id
     WHERE r.id = ?`,
    [req.params.id]
  );

  if (!rows.length) {
    return next(new ErrorResponse('Incentive rule not found', 404));
  }

  res.status(200).json({ success: true, data: rows[0] });
});

// @desc    Update incentive rule
// @route   PUT /api/v1/incentives/rules/:id
// @access  Private (Super Admin, Admin)
exports.updateRule = asyncHandler(async (req, res, next) => {
  const rule = await IncentiveRule.findById(req.params.id);
  if (!rule) {
    return next(new ErrorResponse('Incentive rule not found', 404));
  }

  const allowedFields = [
    'name', 'description', 'type', 'status', 'conditions',
    'reward', 'period', 'maxRecipients',
  ];

  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.description !== undefined) updates.description = req.body.description;
  if (req.body.type !== undefined) updates.type = req.body.type;
  if (req.body.status !== undefined) updates.status = req.body.status;
  if (req.body.maxRecipients !== undefined) updates.maxRecipients = req.body.maxRecipients;

  if (req.body.conditions !== undefined) {
    updates.conditions = JSON.stringify(req.body.conditions);
  }

  if (req.body.reward !== undefined) {
    const r = req.body.reward;
    if (r.type !== undefined) updates.reward_type = r.type;
    if (r.amount !== undefined) updates.reward_amount = r.amount;
    if (r.percentage !== undefined) updates.reward_percentage = r.percentage;
    if (r.tiers !== undefined) updates.reward_tiers = JSON.stringify(r.tiers);
    if (r.walletType !== undefined) updates.reward_walletType = r.walletType;
  }

  if (req.body.period !== undefined) {
    const p = req.body.period;
    if (p.startDate !== undefined) updates.period_startDate = p.startDate;
    if (p.endDate !== undefined) updates.period_endDate = p.endDate;
    if (p.recurring !== undefined) updates.period_recurring = p.recurring;
    if (p.frequency !== undefined) updates.period_frequency = p.frequency;
  }

  if (Object.keys(updates).length === 0) {
    return next(new ErrorResponse('No fields to update', 400));
  }

  const updated = await IncentiveRule.update(req.params.id, updates);

  res.status(200).json({ success: true, data: updated });
});

// @desc    Delete incentive rule
// @route   DELETE /api/v1/incentives/rules/:id
// @access  Private (Super Admin)
exports.deleteRule = asyncHandler(async (req, res, next) => {
  const rule = await IncentiveRule.findById(req.params.id);
  if (!rule) {
    return next(new ErrorResponse('Incentive rule not found', 404));
  }

  const payoutCount = await IncentivePayout.count({ rule_id: rule.id });
  if (payoutCount > 0) {
    return next(new ErrorResponse('Cannot delete rule with existing payouts. Deactivate it instead.', 400));
  }

  await IncentiveRule.delete(rule.id);
  res.status(200).json({ success: true, message: 'Rule deleted' });
});

// @desc    Check if user qualifies for any active incentive rules
// @route   GET /api/v1/incentives/eligibility
// @access  Private (any authenticated user)
exports.checkEligibility = asyncHandler(async (req, res, next) => {
  const now = new Date();
  const pool = getPool();

  const [activeRules] = await pool.query(
    `SELECT * FROM incentive_rules
     WHERE status = 'active'
       AND period_startDate <= ?
       AND (period_endDate IS NULL OR period_endDate >= ?)`,
    [now, now]
  );

  const eligible = [];

  for (const rule of activeRules) {
    if (rule.maxRecipients && rule.currentRecipients >= rule.maxRecipients) {
      continue;
    }

    const periodStart = rule.period_startDate;
    const periodEnd = rule.period_endDate;

    const [orderRows] = await pool.query(
      `SELECT COALESCE(SUM(total), 0) AS totalSales, COUNT(*) AS totalOrders
       FROM orders
       WHERE (client_id = ? OR fieldSalesOfficer_id = ?)
         AND created_at >= ? AND created_at <= ?
         AND status != 'cancelled'`,
      [req.user.id, req.user.id, periodStart, periodEnd]
    );

    const achievement = {
      sales: orderRows[0]?.totalSales || 0,
      orders: orderRows[0]?.totalOrders || 0,
    };

    const cond = typeof rule.conditions === 'string' ? JSON.parse(rule.conditions) : (rule.conditions || {});

    if (cond.minSales && achievement.sales < cond.minSales) continue;
    if (cond.minOrders && achievement.orders < cond.minOrders) continue;
    if (cond.targetAchievement) {
      achievement.targetPercentage = cond.targetAchievement > 0
        ? (achievement.sales / cond.targetAchievement) * 100
        : 0;
      if (achievement.targetPercentage < 100) continue;
    }

    let rewardAmount = 0;
    if (rule.reward_type === 'fixed') {
      rewardAmount = rule.reward_amount;
    } else if (rule.reward_type === 'percentage') {
      rewardAmount = (achievement.sales * rule.reward_percentage) / 100;
    } else if (rule.reward_type === 'tiered') {
      const tiers = typeof rule.reward_tiers === 'string' ? JSON.parse(rule.reward_tiers) : (rule.reward_tiers || []);
      for (const tier of tiers) {
        if (achievement.sales >= tier.min && achievement.sales <= tier.max) {
          rewardAmount = tier.reward;
          break;
        }
      }
    }

    if (rewardAmount <= 0) continue;

    const [alreadyClaimedRows] = await pool.query(
      `SELECT id FROM incentive_payouts
       WHERE user_id = ? AND rule_id = ?
         AND period_startDate = ? AND period_endDate = ?
         AND status IN ('pending', 'approved', 'paid')
       LIMIT 1`,
      [req.user.id, rule.id, periodStart, periodEnd]
    );
    const alreadyClaimed = alreadyClaimedRows[0] || null;

    eligible.push({
      rule: {
        id: rule.id,
        name: rule.name,
        type: rule.type,
        description: rule.description,
        reward_type: rule.reward_type,
        reward_amount: rule.reward_amount,
        reward_percentage: rule.reward_percentage,
        reward_tiers: rule.reward_tiers,
        reward_walletType: rule.reward_walletType,
      },
      achievement,
      estimatedReward: rewardAmount,
      alreadyClaimed: !!alreadyClaimed,
    });
  }

  res.status(200).json({
    success: true,
    count: eligible.length,
    data: eligible,
  });
});

// @desc    User claims eligible incentive
// @route   POST /api/v1/incentives/claim/:ruleId
// @access  Private (any authenticated user)
exports.claimIncentive = asyncHandler(async (req, res, next) => {
  const rule = await IncentiveRule.findById(req.params.ruleId);
  if (!rule) {
    return next(new ErrorResponse('Incentive rule not found', 404));
  }

  if (rule.status !== 'active') {
    return next(new ErrorResponse('This incentive rule is not active', 400));
  }

  const now = new Date();
  if (rule.period_startDate && now < new Date(rule.period_startDate)) {
    return next(new ErrorResponse('This incentive period has not started yet', 400));
  }
  if (rule.period_endDate && now > new Date(rule.period_endDate)) {
    return next(new ErrorResponse('This incentive period has ended', 400));
  }

  if (rule.maxRecipients && rule.currentRecipients >= rule.maxRecipients) {
    return next(new ErrorResponse('Maximum recipients reached for this incentive', 400));
  }

  const periodStart = rule.period_startDate;
  const periodEnd = rule.period_endDate || now;

  const pool = getPool();

  const [existingPayoutRows] = await pool.query(
    `SELECT id FROM incentive_payouts
     WHERE user_id = ? AND rule_id = ?
       AND period_startDate = ? AND period_endDate = ?
       AND status IN ('pending', 'approved', 'paid')
     LIMIT 1`,
    [req.user.id, rule.id, periodStart, periodEnd]
  );
  const existingPayout = existingPayoutRows[0] || null;

  if (existingPayout) {
    return next(new ErrorResponse('You have already claimed this incentive for this period', 400));
  }
  const [orderRows] = await pool.query(
    `SELECT COALESCE(SUM(total), 0) AS totalSales, COUNT(*) AS totalOrders,
            COALESCE(SUM(COALESCE(commission_amount, 0)), 0) AS totalCommission
     FROM orders
     WHERE (client_id = ? OR fieldSalesOfficer_id = ?)
       AND created_at >= ? AND created_at <= ?
       AND status != 'cancelled'`,
    [req.user.id, req.user.id, periodStart, periodEnd]
  );

  const achievement = {
    sales: orderRows[0]?.totalSales || 0,
    orders: orderRows[0]?.totalOrders || 0,
    commission: orderRows[0]?.totalCommission || 0,
  };

  const cond = typeof rule.conditions === 'string' ? JSON.parse(rule.conditions) : (rule.conditions || {});
  if (cond.minSales && achievement.sales < cond.minSales) {
    return next(new ErrorResponse(`Minimum sales of ₹${cond.minSales} required. Current: ₹${achievement.sales}`, 400));
  }
  if (cond.minOrders && achievement.orders < cond.minOrders) {
    return next(new ErrorResponse(`Minimum ${cond.minOrders} orders required. Current: ${achievement.orders}`, 400));
  }
  if (cond.minCommission && achievement.commission < cond.minCommission) {
    return next(new ErrorResponse(`Minimum commission of ₹${cond.minCommission} required`, 400));
  }

  let rewardAmount = 0;
  if (rule.reward_type === 'fixed') {
    rewardAmount = rule.reward_amount;
  } else if (rule.reward_type === 'percentage') {
    rewardAmount = (achievement.sales * rule.reward_percentage) / 100;
  } else if (rule.reward_type === 'tiered') {
    const tiers = typeof rule.reward_tiers === 'string' ? JSON.parse(rule.reward_tiers) : (rule.reward_tiers || []);
    for (const tier of tiers) {
      if (achievement.sales >= tier.min && achievement.sales <= tier.max) {
        rewardAmount = tier.reward;
        break;
      }
    }
  }

  if (rewardAmount <= 0) {
    return next(new ErrorResponse('Calculated reward amount is zero. Requirements not fully met.', 400));
  }

  achievement.targetPercentage = cond.targetAchievement > 0
    ? (achievement.sales / cond.targetAchievement) * 100
    : 0;

  const payout = await IncentivePayout.create({
    user_id: req.user.id,
    rule_id: rule.id,
    amount: rewardAmount,
    walletType: rule.reward_walletType || 'bonus',
    status: 'pending',
    period_startDate: periodStart,
    period_endDate: periodEnd,
    achievement_sales: achievement.sales,
    achievement_orders: achievement.orders,
    achievement_commission: achievement.commission,
    achievement_targetPercentage: achievement.targetPercentage || 0,
  });

  await IncentiveRule.update(rule.id, {
    currentRecipients: (rule.currentRecipients || 0) + 1,
    totalPayout: (parseFloat(rule.totalPayout) || 0) + rewardAmount,
  });

  res.status(201).json({ success: true, data: payout });
});

// @desc    Get user's incentive history
// @route   GET /api/v1/incentives/my
// @access  Private (any authenticated user)
exports.getMyIncentives = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = parseSort(sort);

  const conditions = ['p.user_id = ?'];
  const params = [req.user.id];

  if (status) { conditions.push('p.status = ?'); params.push(status); }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const countParams = [...params];
  const [countRows] = await pool.query(
    `SELECT COUNT(*) as count FROM incentive_payouts p ${where}`,
    countParams
  );
  const total = countRows[0].count;

  params.push(limitNum, offset);
  const [incentives] = await pool.query(
    `SELECT p.*,
            r.name AS rule_name, r.type AS rule_type, r.description AS rule_description,
            r.reward_type AS rule_reward_type, r.reward_amount AS rule_reward_amount,
            r.reward_percentage AS rule_reward_percentage, r.reward_tiers AS rule_reward_tiers,
            r.reward_walletType AS rule_reward_walletType,
            a.name AS approvedByName
     FROM incentive_payouts p
     LEFT JOIN incentive_rules r ON r.id = p.rule_id
     LEFT JOIN users a ON a.id = p.approvedBy_id
     ${where}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    params
  );

  res.status(200).json({
    success: true,
    count: incentives.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: incentives,
  });
});

// @desc    Get all incentive payouts (admin)
// @route   GET /api/v1/incentives/payouts
// @access  Private (Super Admin, Admin)
exports.getAllIncentives = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, type, userId, ruleId, sort = '-createdAt' } = req.query;

  const pool = getPool();
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = parseSort(sort);

  const conditions = [];
  const params = [];

  if (status) { conditions.push('p.status = ?'); params.push(status); }
  if (userId) { conditions.push('p.user_id = ?'); params.push(userId); }

  if (type) {
    if (ruleId) {
      conditions.push('p.rule_id = ?');
      params.push(ruleId);
    } else {
      conditions.push('p.rule_id IN (SELECT id FROM incentive_rules WHERE type = ?)');
      params.push(type);
    }
  } else if (ruleId) {
    conditions.push('p.rule_id = ?');
    params.push(ruleId);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countParams = [...params];
  const [countRows] = await pool.query(
    `SELECT COUNT(*) as count FROM incentive_payouts p ${where}`,
    countParams
  );
  const total = countRows[0].count;

  params.push(limitNum, offset);
  const [payouts] = await pool.query(
    `SELECT p.*,
            u.name AS user_name, u.email AS user_email, u.role AS user_role,
            r.name AS rule_name, r.type AS rule_type, r.description AS rule_description,
            a.name AS approvedByName
     FROM incentive_payouts p
     LEFT JOIN users u ON u.id = p.user_id
     LEFT JOIN incentive_rules r ON r.id = p.rule_id
     LEFT JOIN users a ON a.id = p.approvedBy_id
     ${where}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    params
  );

  res.status(200).json({
    success: true,
    count: payouts.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: payouts,
  });
});

// @desc    Process (approve/reject) incentive payout
// @route   PUT /api/v1/incentives/payouts/:id/process
// @access  Private (Super Admin, Admin)
exports.processIncentive = asyncHandler(async (req, res, next) => {
  const { action, notes } = req.body;

  if (!action || !['approve', 'reject'].includes(action)) {
    return next(new ErrorResponse('Action must be "approve" or "reject"', 400));
  }

  const payout = await IncentivePayout.findById(req.params.id);
  if (!payout) {
    return next(new ErrorResponse('Incentive payout not found', 404));
  }

  if (payout.status !== 'pending') {
    return next(new ErrorResponse('Only pending payouts can be processed', 400));
  }

  const pool = getPool();

  const [userRows] = await pool.query('SELECT name, email FROM users WHERE id = ?', [payout.user_id]);
  const [ruleRows] = await pool.query('SELECT name, type FROM incentive_rules WHERE id = ?', [payout.rule_id]);
  const userName = userRows[0]?.name || '';
  const ruleName = ruleRows[0]?.name || 'Incentive';

  if (action === 'approve') {
    const walletBalanceKey = payout.walletType || 'bonus';
    const balanceField = `balance_${walletBalanceKey}`;

    let wallet = await Wallet.findByUser(payout.user_id);
    if (!wallet) {
      wallet = await Wallet.getOrCreate(payout.user_id);
    }

    await pool.query(
      `UPDATE wallets SET ${balanceField} = ${balanceField} + ?, totalEarned = totalEarned + ? WHERE id = ?`,
      [payout.amount, payout.amount, wallet.id]
    );

    const [updatedWallet] = await pool.query(`SELECT ${balanceField} as bal FROM wallets WHERE id = ?`, [wallet.id]);
    const newBalance = updatedWallet[0]?.bal || 0;

    await pool.query(
      `INSERT INTO wallet_transactions (wallet_id, user_id, type, walletType, amount, balance, status, reference_type, reference_id, description, processedBy_id)
       VALUES (?, ?, 'credit', ?, ?, ?, 'completed', 'incentive', ?, ?, ?)`,
      [wallet.id, payout.user_id, walletBalanceKey, payout.amount, newBalance, payout.id, `Incentive payout approved: ${ruleName}`, req.user.id]
    );

    await IncentivePayout.update(payout.id, {
      status: 'paid',
      approvedBy_id: req.user.id,
      approvedAt: new Date(),
      paidAt: new Date(),
      notes: notes || 'Approved by admin',
    });

    await Notification.create({
      recipient_id: payout.user_id,
      type: 'custom',
      title: 'Incentive Approved',
      message: `Your incentive of ₹${payout.amount} for "${ruleName}" has been approved and credited to your wallet.`,
      data: { payoutId: payout.id },
    });

    const updatedPayout = await IncentivePayout.findById(payout.id);

    res.status(200).json({ success: true, data: updatedPayout });
  } else {
    await IncentivePayout.update(payout.id, {
      status: 'rejected',
      approvedBy_id: req.user.id,
      approvedAt: new Date(),
      notes: notes || 'Rejected by admin',
    });

    await Notification.create({
      recipient_id: payout.user_id,
      type: 'custom',
      title: 'Incentive Rejected',
      message: `Your incentive claim for "${ruleName}" has been rejected. ${notes || ''}`,
      data: { payoutId: payout.id },
    });

    const updatedPayout = await IncentivePayout.findById(payout.id);

    res.status(200).json({ success: true, data: updatedPayout });
  }
});

// @desc    Get incentive stats
// @route   GET /api/v1/incentives/stats
// @access  Private (Super Admin, Admin)
exports.getIncentiveStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfQuarter = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [
    [totalPayouts],
    [monthlyPayouts],
    [quarterlyPayouts],
    [yearlyPayouts],
    [byType],
    [byStatus],
    [recentPayouts],
  ] = await Promise.all([
    pool.query(
      `SELECT status, COUNT(*) as count, SUM(amount) as totalAmount
       FROM incentive_payouts
       GROUP BY status`
    ),
    pool.query(
      `SELECT status, COUNT(*) as count, SUM(amount) as totalAmount
       FROM incentive_payouts
       WHERE created_at >= ?
       GROUP BY status`,
      [startOfMonth]
    ),
    pool.query(
      `SELECT status, COUNT(*) as count, SUM(amount) as totalAmount
       FROM incentive_payouts
       WHERE created_at >= ?
       GROUP BY status`,
      [startOfQuarter]
    ),
    pool.query(
      `SELECT status, COUNT(*) as count, SUM(amount) as totalAmount
       FROM incentive_payouts
       WHERE created_at >= ?
       GROUP BY status`,
      [startOfYear]
    ),
    pool.query(
      `SELECT r.type AS _id, COUNT(*) as count, SUM(p.amount) as totalAmount,
              SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END) as paidAmount
       FROM incentive_payouts p
       LEFT JOIN incentive_rules r ON r.id = p.rule_id
       GROUP BY r.type`
    ),
    pool.query(
      `SELECT status, COUNT(*) as count, SUM(amount) as totalAmount
       FROM incentive_payouts
       GROUP BY status`
    ),
    pool.query(
      `SELECT p.*,
              u.name AS user_name, u.email AS user_email, u.role AS user_role,
              r.name AS rule_name, r.type AS rule_type
       FROM incentive_payouts p
       LEFT JOIN users u ON u.id = p.user_id
       LEFT JOIN incentive_rules r ON r.id = p.rule_id
       ORDER BY p.created_at DESC
       LIMIT 10`
    ),
  ]);

  res.status(200).json({
    success: true,
    data: {
      total: totalPayouts,
      monthly: monthlyPayouts,
      quarterly: quarterlyPayouts,
      yearly: yearlyPayouts,
      byType,
      byStatus,
      recentPayouts,
    },
  });
});

// @desc    Auto-process monthly/quarterly bonuses (system/cron)
// @route   POST /api/v1/incentives/auto-process
// @access  Private (Super Admin) or System
exports.autoProcessMonthly = asyncHandler(async (req, res, next) => {
  const now = new Date();
  const pool = getPool();

  const [eligibleRules] = await pool.query(
    `SELECT * FROM incentive_rules
     WHERE status = 'active'
       AND type IN ('monthly_bonus', 'quarterly_bonus')
       AND period_recurring = TRUE
       AND period_startDate <= ?`,
    [now]
  );

  const processed = [];
  const skipped = [];

  for (const rule of eligibleRules) {
    let periodStart, periodEnd;
    const frequency = rule.period_frequency;

    if (frequency === 'monthly') {
      periodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      periodEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    } else if (frequency === 'quarterly') {
      const currentQuarter = Math.floor(now.getMonth() / 3);
      periodStart = new Date(now.getFullYear(), (currentQuarter - 1) * 3, 1);
      periodEnd = new Date(now.getFullYear(), currentQuarter * 3, 0, 23, 59, 59);
    } else {
      continue;
    }

    if (rule.maxRecipients && rule.currentRecipients >= rule.maxRecipients) {
      skipped.push({ ruleId: rule.id, ruleName: rule.name, reason: 'Max recipients reached' });
      continue;
    }

    const [existingRows] = await pool.query(
      `SELECT id FROM incentive_payouts
       WHERE rule_id = ? AND period_startDate = ? AND period_endDate = ?`,
      [rule.id, periodStart, periodEnd]
    );

    if (existingRows.length) {
      skipped.push({ ruleId: rule.id, ruleName: rule.name, reason: 'Already processed for this period' });
      continue;
    }

    const conditions = typeof rule.conditions === 'string' ? JSON.parse(rule.conditions) : (rule.conditions || {});

    let stateFilter = '';
    const orderParams = [periodStart, periodEnd];
    if (conditions.states && conditions.states.length > 0) {
      stateFilter = `AND JSON_UNQUOTE(JSON_EXTRACT(shippingAddress, '$.state')) IN (${conditions.states.map(() => '?').join(',')})`;
      orderParams.push(...conditions.states);
    }

    const [userStats] = await pool.query(
      `SELECT COALESCE(client_id, fieldSalesOfficer_id) AS userId,
              SUM(total) AS totalSales,
              COUNT(*) AS totalOrders,
              SUM(COALESCE(commission_amount, 0)) AS totalCommission
       FROM orders
       WHERE created_at >= ? AND created_at <= ?
         AND status != 'cancelled'
         ${stateFilter}
       GROUP BY userId`,
      orderParams
    );

    let newPayouts = 0;
    let totalRecipientsAdd = 0;
    let totalPayoutAdd = 0;

    for (const stat of userStats) {
      if (!stat.userId) continue;

      const achievement = {
        sales: parseFloat(stat.totalSales) || 0,
        orders: parseInt(stat.totalOrders) || 0,
        commission: parseFloat(stat.totalCommission) || 0,
      };

      if (conditions.minSales && achievement.sales < conditions.minSales) continue;
      if (conditions.minOrders && achievement.orders < conditions.minOrders) continue;
      if (conditions.minCommission && achievement.commission < conditions.minCommission) continue;
      if (conditions.targetAchievement) {
        const pct = (achievement.sales / conditions.targetAchievement) * 100;
        achievement.targetPercentage = pct;
        if (pct < 100) continue;
      }

      let rewardAmount = 0;
      if (rule.reward_type === 'fixed') {
        rewardAmount = rule.reward_amount;
      } else if (rule.reward_type === 'percentage') {
        rewardAmount = (achievement.sales * rule.reward_percentage) / 100;
      } else if (rule.reward_type === 'tiered') {
        const tiers = typeof rule.reward_tiers === 'string' ? JSON.parse(rule.reward_tiers) : (rule.reward_tiers || []);
        for (const tier of tiers) {
          if (achievement.sales >= tier.min && achievement.sales <= tier.max) {
            rewardAmount = tier.reward;
            break;
          }
        }
      }

      if (rewardAmount <= 0) continue;

      await IncentivePayout.create({
        user_id: stat.userId,
        rule_id: rule.id,
        amount: rewardAmount,
        walletType: rule.reward_walletType || 'bonus',
        status: 'pending',
        period_startDate: periodStart,
        period_endDate: periodEnd,
        achievement_sales: achievement.sales,
        achievement_orders: achievement.orders,
        achievement_commission: achievement.commission,
        achievement_targetPercentage: achievement.targetPercentage || 0,
      });

      newPayouts++;
      totalRecipientsAdd++;
      totalPayoutAdd += rewardAmount;
    }

    if (totalRecipientsAdd > 0) {
      await IncentiveRule.update(rule.id, {
        currentRecipients: (rule.currentRecipients || 0) + totalRecipientsAdd,
        totalPayout: (parseFloat(rule.totalPayout) || 0) + totalPayoutAdd,
      });
    }

    processed.push({
      ruleId: rule.id,
      ruleName: rule.name,
      type: rule.type,
      period: { startDate: periodStart, endDate: periodEnd },
      newPayouts,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      processed: processed.length,
      skipped: skipped.length,
      details: { processed, skipped },
    },
  });
});
