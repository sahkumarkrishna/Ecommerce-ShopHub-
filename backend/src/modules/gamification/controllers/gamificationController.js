const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Badge = require('../../../models/Badge');
const Achievement = require('../../../models/Achievement');
const Leaderboard = require('../../../models/Leaderboard');
const Mission = require('../../../models/Mission');
const UserMission = require('../../../models/UserMission');
const Streak = require('../../../models/Streak');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

function calcPeriodDates(period) {
  const now = new Date();
  let periodStart, periodEnd;

  switch (period) {
    case 'daily':
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      periodEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      break;
    case 'weekly': {
      const dayOfWeek = now.getDay();
      periodStart = new Date(now);
      periodStart.setDate(now.getDate() - dayOfWeek);
      periodStart.setHours(0, 0, 0, 0);
      periodEnd = new Date(periodStart);
      periodEnd.setDate(periodStart.getDate() + 6);
      periodEnd.setHours(23, 59, 59, 999);
      break;
    }
    case 'monthly':
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    case 'quarterly': {
      const quarter = Math.floor(now.getMonth() / 3);
      periodStart = new Date(now.getFullYear(), quarter * 3, 1);
      periodEnd = new Date(now.getFullYear(), quarter * 3 + 3, 0, 23, 59, 59, 999);
      break;
    }
    case 'yearly':
      periodStart = new Date(now.getFullYear(), 0, 1);
      periodEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      break;
  }

  return { periodStart, periodEnd };
}

function parseSortString(sort) {
  if (!sort) return 'created_at DESC';
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  const dir = desc ? 'DESC' : 'ASC';
  const colMap = {
    createdAt: 'created_at',
    earnedAt: 'earnedAt',
    periodStart: 'periodStart',
  };
  const col = colMap[field] || field;
  return `${col} ${dir}`;
}

// ============================================================
// BADGE CRUD (Admin)
// ============================================================

// @desc    Create a new badge
// @route   POST /api/v1/gamification/badges
// @access  Private (Super Admin, Admin)
exports.createBadge = asyncHandler(async (req, res, next) => {
  const { name, description, icon, category, tier, criteria, points } = req.body;

  if (!name) {
    return next(new ErrorResponse('Badge name is required', 400));
  }

  const existing = await Badge.findOne({ name });
  if (existing) {
    return next(new ErrorResponse('Badge with this name already exists', 400));
  }

  const badge = await Badge.create({
    name,
    description,
    icon,
    category,
    tier,
    criteria_type: criteria?.type || null,
    criteria_value: criteria?.value || null,
    criteria_period: criteria?.period || null,
    points,
  });

  res.status(201).json({ success: true, data: badge });
});

// @desc    Get all badges
// @route   GET /api/v1/gamification/badges
// @access  Private (authenticated)
exports.getAllBadges = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, category, tier, isActive, sort = '-createdAt' } = req.query;

  const query = {};
  if (category) query.category = category;
  if (tier) query.tier = tier;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [badges, total] = await Promise.all([
    Badge.find(query, {}, { orderBy: parseSortString(sort), limit: limitNum, offset }),
    Badge.count(query),
  ]);

  res.status(200).json({
    success: true,
    count: badges.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: badges,
  });
});

// @desc    Update a badge
// @route   PUT /api/v1/gamification/badges/:id
// @access  Private (Super Admin, Admin)
exports.updateBadge = asyncHandler(async (req, res, next) => {
  const badge = await Badge.findById(req.params.id);
  if (!badge) {
    return next(new ErrorResponse('Badge not found', 404));
  }

  if (req.body.name && req.body.name !== badge.name) {
    const duplicate = await Badge.findOne({ name: req.body.name });
    if (duplicate && duplicate.id !== badge.id) {
      return next(new ErrorResponse('Badge with this name already exists', 400));
    }
  }

  const updatedBadge = await Badge.update(badge.id, req.body);

  res.status(200).json({ success: true, data: updatedBadge });
});

// @desc    Delete a badge
// @route   DELETE /api/v1/gamification/badges/:id
// @access  Private (Super Admin, Admin)
exports.deleteBadge = asyncHandler(async (req, res, next) => {
  const badge = await Badge.findById(req.params.id);
  if (!badge) {
    return next(new ErrorResponse('Badge not found', 404));
  }

  const achievementCount = await Achievement.count({ badge_id: badge.id });
  if (achievementCount > 0) {
    return next(new ErrorResponse(`Cannot delete badge with ${achievementCount} earned achievement(s). Deactivate it instead.`, 400));
  }

  await Badge.delete(badge.id);
  res.status(200).json({ success: true, message: 'Badge deleted' });
});

// ============================================================
// ACHIEVEMENTS
// ============================================================

// @desc    Get current user's earned badges
// @route   GET /api/v1/gamification/achievements
// @access  Private (authenticated)
exports.getMyAchievements = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, category, sort = '-earnedAt' } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const pool = getPool();
  const params = [req.user.id];
  let where = 'WHERE a.user_id = ?';
  let countWhere = 'WHERE a.user_id = ?';

  if (category) {
    where += ' AND b.category = ?';
    params.push(category);
  }

  const countParams = [req.user.id];
  if (category) {
    countWhere += ' AND b.category = ?';
    countParams.push(category);
  }

  const sortCol = sort.startsWith('-') ? sort.slice(1) : sort;
  const sortDir = sort.startsWith('-') ? 'DESC' : 'ASC';
  const colMap = { earnedAt: 'a.earnedAt', createdAt: 'a.created_at' };
  const orderCol = colMap[sortCol] || 'a.earnedAt';

  const countSql = `SELECT COUNT(*) as count FROM achievements a JOIN badges b ON a.badge_id = b.id ${countWhere}`;
  const [[countRow]] = await pool.query(countSql, countParams);
  const total = countRow.count;

  const sql = `
    SELECT a.*, b.name as badgeName, b.icon as badgeIcon, b.category as badgeCategory,
           b.tier as badgeTier, b.points as badgePoints
    FROM achievements a
    JOIN badges b ON a.badge_id = b.id
    ${where}
    ORDER BY ${orderCol} ${sortDir}
    LIMIT ? OFFSET ?
  `;
  const [achievements] = await pool.query(sql, [...params, limitNum, offset]);

  res.status(200).json({
    success: true,
    count: achievements.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: achievements,
  });
});

// @desc    Award a badge to a user (admin/system)
// @route   POST /api/v1/gamification/achievements/award
// @access  Private (Super Admin, Admin)
exports.awardBadge = asyncHandler(async (req, res, next) => {
  const { userId, badgeId, metadata } = req.body;

  if (!userId || !badgeId) {
    return next(new ErrorResponse('userId and badgeId are required', 400));
  }

  const user = await User.findById(userId);
  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  const badge = await Badge.findById(badgeId);
  if (!badge) {
    return next(new ErrorResponse('Badge not found', 404));
  }
  if (!badge.isActive) {
    return next(new ErrorResponse('Badge is not active', 400));
  }

  const existing = await Achievement.hasEarned(userId, badgeId);
  if (existing) {
    return next(new ErrorResponse('User already has this badge', 400));
  }

  const achievement = await Achievement.create({
    user_id: userId,
    badge_id: badgeId,
    metadata: { ...metadata, awardedBy: req.user.id, awardedAt: new Date() },
  });

  // Update streak XP if badge has points
  if (badge.points > 0) {
    const pool = getPool();
    await pool.query(
      `INSERT INTO streaks (user_id, xp, totalPoints)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE xp = xp + VALUES(xp), totalPoints = totalPoints + VALUES(totalPoints)`,
      [userId, badge.points, badge.points]
    );
  }

  // Fetch badge info for response
  res.status(201).json({ success: true, data: { ...achievement, badge } });
});

// ============================================================
// LEADERBOARD
// ============================================================

// @desc    Get leaderboard by period
// @route   GET /api/v1/gamification/leaderboard
// @access  Private (authenticated)
exports.getLeaderboard = asyncHandler(async (req, res, next) => {
  const { period = 'monthly', page = 1, limit = 50 } = req.query;

  if (!['daily', 'weekly', 'monthly', 'quarterly', 'yearly'].includes(period)) {
    return next(new ErrorResponse('Invalid period. Must be daily, weekly, monthly, quarterly, or yearly', 400));
  }

  const { periodStart, periodEnd } = calcPeriodDates(period);
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const pool = getPool();

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) as count FROM leaderboards WHERE period = ? AND periodStart <= ? AND periodEnd >= ?`,
    [period, periodEnd, periodStart]
  );
  const total = countRow.count;

  const [entries] = await pool.query(
    `SELECT l.*, u.name, u.email, u.role, u.avatar
     FROM leaderboards l
     LEFT JOIN users u ON l.user_id = u.id
     WHERE l.period = ? AND l.periodStart <= ? AND l.periodEnd >= ?
     ORDER BY l.score DESC
     LIMIT ? OFFSET ?`,
    [period, periodEnd, periodStart, limitNum, offset]
  );

  entries.forEach((entry, index) => {
    entry.rank = offset + index + 1;
  });

  res.status(200).json({
    success: true,
    count: entries.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    period,
    periodStart,
    periodEnd,
    data: entries,
  });
});

// @desc    Recalculate leaderboard scores
// @route   POST /api/v1/gamification/leaderboard/update
// @access  Private (Super Admin, Admin)
exports.updateLeaderboard = asyncHandler(async (req, res, next) => {
  const { period = 'monthly' } = req.body;

  if (!['daily', 'weekly', 'monthly', 'quarterly', 'yearly'].includes(period)) {
    return next(new ErrorResponse('Invalid period', 400));
  }

  const { periodStart, periodEnd } = calcPeriodDates(period);
  const pool = getPool();

  // Get all active users who have placed orders in the period, with commission and lead stats
  const [orderStats] = await pool.query(`
    SELECT
      COALESCE(o.fieldSalesOfficer_id, o.client_id) AS userId,
      COUNT(DISTINCT o.id) AS salesCount,
      COALESCE(SUM(o.total), 0) AS salesAmount,
      COALESCE(c.commissionEarned, 0) AS commissionEarned,
      COALESCE(c.ordersCount, 0) AS ordersCount,
      COALESCE(l.leadsConverted, 0) AS leadsConverted
    FROM orders o
    LEFT JOIN (
      SELECT fieldSalesOfficer_id AS userId,
             SUM(commissionAmount) AS commissionEarned,
             COUNT(*) AS ordersCount
      FROM commissions
      WHERE created_at >= ? AND created_at <= ?
      GROUP BY fieldSalesOfficer_id
    ) c ON c.userId = COALESCE(o.fieldSalesOfficer_id, o.client_id)
    LEFT JOIN (
      SELECT assignedTo_id AS userId,
             COUNT(*) AS leadsConverted
      FROM leads
      WHERE status = 'converted' AND created_at >= ? AND created_at <= ?
      GROUP BY assignedTo_id
    ) l ON l.userId = COALESCE(o.fieldSalesOfficer_id, o.client_id)
    WHERE o.created_at >= ? AND o.created_at <= ?
      AND o.status NOT IN ('cancelled', 'draft')
    GROUP BY userId, c.commissionEarned, c.ordersCount, l.leadsConverted
  `, [periodStart, periodEnd, periodStart, periodEnd, periodStart, periodEnd]);

  // Fetch badge counts per user in the period
  const [badgeCounts] = await pool.query(
    `SELECT user_id, COUNT(*) as badgesEarned
     FROM achievements
     WHERE earnedAt >= ? AND earnedAt <= ?
     GROUP BY user_id`,
    [periodStart, periodEnd]
  );
  const badgeMap = {};
  badgeCounts.forEach((b) => {
    badgeMap[b.user_id] = b.badgesEarned;
  });

  // Fetch streak data
  const userIds = orderStats.map((s) => s.userId).filter(Boolean);
  const streakMap = {};
  if (userIds.length > 0) {
    const [streaks] = await pool.query(
      `SELECT user_id, currentStreak FROM streaks WHERE user_id IN (${userIds.map(() => '?').join(',')})`,
      userIds
    );
    streaks.forEach((s) => {
      streakMap[s.user_id] = s.currentStreak;
    });
  }

  // Upsert leaderboard entries
  for (const s of orderStats) {
    if (!s.userId) continue;
    const score = Math.round(
      (s.salesAmount * 0.01) +
      (s.salesCount * 10) +
      (s.commissionEarned * 0.05) +
      (s.leadsConverted * 25)
    );
    const xp = score;

    let level = 1;
    let remainingXp = xp;
    while (remainingXp >= level * 100) {
      remainingXp -= level * 100;
      level++;
    }

    await pool.query(
      `INSERT INTO leaderboards
        (user_id, period, periodStart, periodEnd, score, level, xp,
         metrics_salesCount, metrics_salesAmount, metrics_ordersCount,
         metrics_commissionEarned, metrics_leadsConverted, metrics_visitsCompleted,
         metrics_streakDays, metrics_badgesEarned)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON DUPLICATE KEY UPDATE
         score = VALUES(score), level = VALUES(level), xp = VALUES(xp),
         metrics_salesCount = VALUES(metrics_salesCount),
         metrics_salesAmount = VALUES(metrics_salesAmount),
         metrics_ordersCount = VALUES(metrics_ordersCount),
         metrics_commissionEarned = VALUES(metrics_commissionEarned),
         metrics_leadsConverted = VALUES(metrics_leadsConverted),
         metrics_streakDays = VALUES(metrics_streakDays),
         metrics_badgesEarned = VALUES(metrics_badgesEarned)`,
      [
        s.userId, period, periodStart, periodEnd, score, level, xp,
        s.salesCount, s.salesAmount, s.ordersCount,
        s.commissionEarned, s.leadsConverted,
        streakMap[s.userId] || 0, badgeMap[s.userId] || 0,
      ]
    );
  }

  // Assign ranks based on score
  const [allEntries] = await pool.query(
    `SELECT id, score FROM leaderboards
     WHERE period = ? AND periodStart = ? AND periodEnd = ?
     ORDER BY score DESC`,
    [period, periodStart, periodEnd]
  );
  for (let i = 0; i < allEntries.length; i++) {
    await pool.query('UPDATE leaderboards SET `rank` = ? WHERE id = ?', [i + 1, allEntries[i].id]);
  }

  res.status(200).json({
    success: true,
    message: `Leaderboard updated for ${period} period`,
    count: orderStats.length,
  });
});

// @desc    Get current user's rank and score
// @route   GET /api/v1/gamification/leaderboard/me
// @access  Private (authenticated)
exports.getMyRank = asyncHandler(async (req, res, next) => {
  const { period = 'monthly' } = req.query;

  const { periodStart, periodEnd } = calcPeriodDates(period);
  const pool = getPool();

  const [[entry]] = await pool.query(
    `SELECT l.*, u.name, u.email, u.role, u.avatar
     FROM leaderboards l
     LEFT JOIN users u ON l.user_id = u.id
     WHERE l.user_id = ? AND l.period = ? AND l.periodStart <= ? AND l.periodEnd >= ?
     LIMIT 1`,
    [req.user.id, period, periodEnd, periodStart]
  );

  if (!entry) {
    return res.status(200).json({
      success: true,
      data: {
        rank: null,
        score: 0,
        period,
        periodStart,
        periodEnd,
        metrics: {},
        message: 'No data for this period yet',
      },
    });
  }

  // Count users ranked higher
  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) as count FROM leaderboards
     WHERE period = ? AND periodStart <= ? AND periodEnd >= ? AND score > ?`,
    [period, periodEnd, periodStart, entry.score]
  );
  entry.rank = countRow.count + 1;

  res.status(200).json({ success: true, data: entry });
});

// ============================================================
// MISSION CRUD (Admin)
// ============================================================

// @desc    Create a new mission
// @route   POST /api/v1/gamification/missions
// @access  Private (Super Admin, Admin)
exports.createMission = asyncHandler(async (req, res, next) => {
  const { name, description, type, objective, reward, startDate, endDate, maxParticipants } = req.body;

  if (!name || !objective) {
    return next(new ErrorResponse('Mission name and objective are required', 400));
  }

  if (!objective.target || objective.target <= 0) {
    return next(new ErrorResponse('Objective target must be greater than 0', 400));
  }

  const mission = await Mission.create({
    name,
    description,
    type,
    objective_type: objective.type || null,
    objective_target: objective.target,
    objective_metric: objective.metric || null,
    reward_xp: reward?.xp || 0,
    reward_badge_id: reward?.badge || null,
    reward_walletBonus: reward?.walletBonus || null,
    startDate,
    endDate,
    maxParticipants,
  });

  res.status(201).json({ success: true, data: mission });
});

// @desc    Get all missions
// @route   GET /api/v1/gamification/missions
// @access  Private (authenticated)
exports.getAllMissions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, type, isActive, sort = '-createdAt' } = req.query;

  const query = {};
  if (type) query.type = type;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const pool = getPool();

  const [missions, total] = await Promise.all([
    (async () => {
      const sql = `
        SELECT m.*, b.name as rewardBadgeName, b.icon as rewardBadgeIcon, b.tier as rewardBadgeTier
        FROM missions m
        LEFT JOIN badges b ON m.reward_badge_id = b.id
        ${Object.keys(query).length > 0
          ? 'WHERE ' + Object.entries(query).map(([k]) => `\`${k}\` = ?`).join(' AND ')
          : ''}
        ORDER BY ${parseSortString(sort)}
        LIMIT ? OFFSET ?
      `;
      const params = [...Object.values(query), limitNum, offset];
      const [rows] = await pool.query(sql, params);
      return rows;
    })(),
    Mission.count(query),
  ]);

  res.status(200).json({
    success: true,
    count: missions.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: missions,
  });
});

// @desc    Update a mission
// @route   PUT /api/v1/gamification/missions/:id
// @access  Private (Super Admin, Admin)
exports.updateMission = asyncHandler(async (req, res, next) => {
  const mission = await Mission.findById(req.params.id);
  if (!mission) {
    return next(new ErrorResponse('Mission not found', 404));
  }

  const updatedMission = await Mission.update(mission.id, req.body);

  // Fetch reward badge info
  if (updatedMission.reward_badge_id) {
    const badge = await Badge.findById(updatedMission.reward_badge_id);
    updatedMission.rewardBadge = badge;
  }

  res.status(200).json({ success: true, data: updatedMission });
});

// @desc    Delete a mission
// @route   DELETE /api/v1/gamification/missions/:id
// @access  Private (Super Admin, Admin)
exports.deleteMission = asyncHandler(async (req, res, next) => {
  const mission = await Mission.findById(req.params.id);
  if (!mission) {
    return next(new ErrorResponse('Mission not found', 404));
  }

  const participantCount = await UserMission.count({ mission_id: mission.id });
  if (participantCount > 0) {
    return next(new ErrorResponse(`Cannot delete mission with ${participantCount} participant(s). Deactivate it instead.`, 400));
  }

  await Mission.delete(mission.id);
  res.status(200).json({ success: true, message: 'Mission deleted' });
});

// ============================================================
// USER MISSIONS
// ============================================================

// @desc    Get current user's missions
// @route   GET /api/v1/gamification/missions/my
// @access  Private (authenticated)
exports.getMyMissions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-createdAt' } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const pool = getPool();

  const query = { 'um.user_id': req.user.id };
  if (status) query['um.status'] = status;

  const whereClauses = ['um.user_id = ?'];
  const params = [req.user.id];
  if (status) {
    whereClauses.push('um.status = ?');
    params.push(status);
  }

  const sortCol = sort.startsWith('-') ? sort.slice(1) : sort;
  const sortDir = sort.startsWith('-') ? 'DESC' : 'ASC';
  const colMap = { createdAt: 'um.created_at' };
  const orderCol = colMap[sortCol] || 'um.created_at';

  const countSql = `SELECT COUNT(*) as count FROM user_missions um WHERE ${whereClauses.join(' AND ')}`;
  const [[countRow]] = await pool.query(countSql, params);
  const total = countRow.count;

  const sql = `
    SELECT um.*,
           m.name as missionName, m.description as missionDescription, m.type as missionType,
           m.reward_xp, m.reward_badge_id, m.reward_walletBonus,
           m.objective_type, m.objective_target, m.objective_metric,
           b.name as rewardBadgeName, b.icon as rewardBadgeIcon, b.tier as rewardBadgeTier
    FROM user_missions um
    JOIN missions m ON um.mission_id = m.id
    LEFT JOIN badges b ON m.reward_badge_id = b.id
    WHERE ${whereClauses.join(' AND ')}
    ORDER BY ${orderCol} ${sortDir}
    LIMIT ? OFFSET ?
  `;
  const [userMissions] = await pool.query(sql, [...params, limitNum, offset]);

  res.status(200).json({
    success: true,
    count: userMissions.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: userMissions,
  });
});

// @desc    Join a mission
// @route   POST /api/v1/gamification/missions/:id/join
// @access  Private (authenticated)
exports.joinMission = asyncHandler(async (req, res, next) => {
  const mission = await Mission.findById(req.params.id);
  if (!mission) {
    return next(new ErrorResponse('Mission not found', 404));
  }
  if (!mission.isActive) {
    return next(new ErrorResponse('Mission is not active', 400));
  }

  const now = new Date();
  if (mission.endDate && mission.endDate < now) {
    return next(new ErrorResponse('Mission has ended', 400));
  }
  if (mission.startDate && mission.startDate > now) {
    return next(new ErrorResponse('Mission has not started yet', 400));
  }

  if (mission.maxParticipants && mission.currentParticipants >= mission.maxParticipants) {
    return next(new ErrorResponse('Mission is full', 400));
  }

  const existing = await UserMission.findOne({ user_id: req.user.id, mission_id: mission.id });
  if (existing) {
    return next(new ErrorResponse('Already joined this mission', 400));
  }

  const userMission = await UserMission.create({
    user_id: req.user.id,
    mission_id: mission.id,
    target: mission.objective_target,
    progress: 0,
    status: 'active',
  });

  // Increment participant count
  const pool = getPool();
  await pool.query(
    'UPDATE missions SET currentParticipants = currentParticipants + 1 WHERE id = ?',
    [mission.id]
  );

  // Fetch full joined data
  const [[fullMission]] = await pool.query(
    `SELECT um.*, m.name as missionName, m.description as missionDescription, m.type as missionType,
            m.reward_xp, m.reward_badge_id, m.reward_walletBonus,
            m.objective_type, m.objective_target, m.objective_metric,
            b.name as rewardBadgeName, b.icon as rewardBadgeIcon, b.tier as rewardBadgeTier
     FROM user_missions um
     JOIN missions m ON um.mission_id = m.id
     LEFT JOIN badges b ON m.reward_badge_id = b.id
     WHERE um.id = ?`,
    [userMission.id]
  );

  res.status(201).json({ success: true, data: fullMission });
});

// @desc    Update mission progress
// @route   PUT /api/v1/gamification/missions/:missionId/progress
// @access  Private (Super Admin, Admin)
exports.updateMissionProgress = asyncHandler(async (req, res, next) => {
  const { userId, progress } = req.body;
  const targetUserId = userId || req.user.id;

  const userMission = await UserMission.findOne({
    user_id: targetUserId,
    mission_id: req.params.missionId,
  });

  if (!userMission) {
    return next(new ErrorResponse('User has not joined this mission', 404));
  }

  if (userMission.status !== 'active') {
    return next(new ErrorResponse(`Mission is already ${userMission.status}`, 400));
  }

  if (progress === undefined || progress < 0) {
    return next(new ErrorResponse('Valid progress value is required', 400));
  }

  const newProgress = Math.min(progress, userMission.target);
  const pool = getPool();
  const updateData = { progress: newProgress };

  if (newProgress >= userMission.target) {
    updateData.status = 'completed';
    updateData.completedAt = new Date();

    // Award rewards
    const mission = await Mission.findById(userMission.mission_id);
    if (mission) {
      if (mission.reward_xp && mission.reward_xp > 0) {
        await pool.query(
          `INSERT INTO streaks (user_id, xp, totalPoints)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE xp = xp + VALUES(xp), totalPoints = totalPoints + VALUES(totalPoints)`,
          [targetUserId, mission.reward_xp, mission.reward_xp]
        );
      }

      if (mission.reward_badge_id) {
        const existingAchievement = await Achievement.hasEarned(targetUserId, mission.reward_badge_id);
        if (!existingAchievement) {
          await Achievement.create({
            user_id: targetUserId,
            badge_id: mission.reward_badge_id,
            metadata: { source: 'mission', missionId: mission.id },
          });
        }
      }

      updateData.rewarded = true;
    }
  }

  await UserMission.update(userMission.id, updateData);

  // Fetch full joined data
  const [[fullData]] = await pool.query(
    `SELECT um.*, m.name as missionName, m.description as missionDescription, m.type as missionType,
            m.reward_xp, m.reward_badge_id, m.reward_walletBonus,
            m.objective_type, m.objective_target, m.objective_metric,
            b.name as rewardBadgeName, b.icon as rewardBadgeIcon, b.tier as rewardBadgeTier
     FROM user_missions um
     JOIN missions m ON um.mission_id = m.id
     LEFT JOIN badges b ON m.reward_badge_id = b.id
     WHERE um.id = ?`,
    [userMission.id]
  );

  res.status(200).json({ success: true, data: fullData });
});

// ============================================================
// STREAK
// ============================================================

// @desc    Get current user's streak data
// @route   GET /api/v1/gamification/streak
// @access  Private (authenticated)
exports.getStreak = asyncHandler(async (req, res, next) => {
  let streak = await Streak.findByUser(req.user.id);

  if (!streak) {
    streak = await Streak.create({
      user_id: req.user.id,
      currentStreak: 0,
      longestStreak: 0,
      totalPoints: 0,
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
    });
  }

  // Check if streak is broken (no activity today or yesterday)
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (streak.lastActivityDate) {
    const lastActivity = new Date(streak.lastActivityDate);
    const lastActivityDay = new Date(lastActivity.getFullYear(), lastActivity.getMonth(), lastActivity.getDate());

    if (lastActivityDay < yesterday) {
      streak.currentStreak = 0;
      const pool = getPool();
      await pool.query('UPDATE streaks SET currentStreak = 0 WHERE id = ?', [streak.id]);
    }
  }

  res.status(200).json({ success: true, data: streak });
});

// @desc    Record activity and update streak
// @route   POST /api/v1/gamification/streak/update
// @access  Private (authenticated)
exports.updateStreak = asyncHandler(async (req, res, next) => {
  const { type = 'login', points = 1 } = req.body;

  const validTypes = ['visit', 'sale', 'login', 'order', 'lead'];
  if (!validTypes.includes(type)) {
    return next(new ErrorResponse(`Invalid activity type. Must be one of: ${validTypes.join(', ')}`, 400));
  }

  let streak = await Streak.findByUser(req.user.id);
  if (!streak) {
    streak = await Streak.create({
      user_id: req.user.id,
      currentStreak: 0,
      longestStreak: 0,
      totalPoints: 0,
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
    });
  }

  const pool = getPool();

  // Check if already logged activity today via streak_activities table
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const [[existingActivity]] = await pool.query(
    'SELECT id FROM streak_activities WHERE streak_id = ? AND DATE(date) = ? AND type = ?',
    [streak.id, todayStr, type]
  );

  if (existingActivity) {
    return res.status(200).json({
      success: true,
      message: 'Activity already recorded today',
      data: streak,
    });
  }

  // Insert activity
  await pool.query(
    'INSERT INTO streak_activities (streak_id, date, type, points) VALUES (?, NOW(), ?, ?)',
    [streak.id, type, points]
  );

  // Update streak logic
  const todayMs = today.getTime();
  let newCurrentStreak = 1;

  if (streak.lastActivityDate) {
    const lastDay = new Date(
      streak.lastActivityDate.getFullYear(),
      streak.lastActivityDate.getMonth(),
      streak.lastActivityDate.getDate()
    );
    const lastDayMs = lastDay.getTime();
    const diffDays = Math.round((todayMs - lastDayMs) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      newCurrentStreak = streak.currentStreak + 1;
    } else if (diffDays === 0) {
      newCurrentStreak = streak.currentStreak;
    }
  }

  const newLongestStreak = Math.max(newCurrentStreak, streak.longestStreak);

  // Calculate XP and level
  let newTotalPoints = streak.totalPoints + points;
  let newXp = streak.xp + points;
  let newLevel = streak.level;
  let newXpToNextLevel = streak.xpToNextLevel;

  while (newXp >= newXpToNextLevel) {
    newXp -= newXpToNextLevel;
    newLevel += 1;
    newXpToNextLevel = Math.floor(newXpToNextLevel * 1.5);
  }

  await pool.query(
    `UPDATE streaks
     SET currentStreak = ?, longestStreak = ?, lastActivityDate = NOW(),
         totalPoints = ?, xp = ?, level = ?, xpToNextLevel = ?
     WHERE id = ?`,
    [newCurrentStreak, newLongestStreak, newTotalPoints, newXp, newLevel, newXpToNextLevel, streak.id]
  );

  // Fetch updated streak
  const [updatedRows] = await pool.query('SELECT * FROM streaks WHERE id = ?', [streak.id]);
  res.status(200).json({ success: true, data: updatedRows[0] });
});

// ============================================================
// LEVEL
// ============================================================

// @desc    Get current user's level and XP progress
// @route   GET /api/v1/gamification/level
// @access  Private (authenticated)
exports.getMyLevel = asyncHandler(async (req, res, next) => {
  let streak = await Streak.findByUser(req.user.id);

  if (!streak) {
    streak = await Streak.create({
      user_id: req.user.id,
      currentStreak: 0,
      longestStreak: 0,
      totalPoints: 0,
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
    });
  }

  const totalXpForCurrentLevel = streak.xpToNextLevel;
  const progressPercent = Math.round((streak.xp / totalXpForCurrentLevel) * 100);

  // Get level history from leaderboard
  const pool = getPool();
  const [leaderboardEntries] = await pool.query(
    `SELECT period, level, score, periodStart, periodEnd
     FROM leaderboards
     WHERE user_id = ?
     ORDER BY periodStart DESC
     LIMIT 5`,
    [req.user.id]
  );

  res.status(200).json({
    success: true,
    data: {
      level: streak.level,
      xp: streak.xp,
      xpToNextLevel: streak.xpToNextLevel,
      totalXp: streak.totalPoints,
      progressPercent,
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      totalPoints: streak.totalPoints,
      leaderboardHistory: leaderboardEntries,
    },
  });
});

// ============================================================
// GAMIFICATION DASHBOARD (Admin)
// ============================================================

// @desc    Admin gamification overview
// @route   GET /api/v1/gamification/dashboard
// @access  Private (Super Admin, Admin)
exports.getGamificationDashboard = asyncHandler(async (req, res, next) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const pool = getPool();

  const [
    [totalBadgesRow],
    [activeBadgesRow],
    [activeMissionsRow],
    [totalMissionsRow],
    [totalAchievementsRow],
    [monthlyAchievementsRow],
    [totalParticipantsRow],
    [monthlyParticipantsRow],
    leaderboardStats,
    topPerformers,
    badgesByCategory,
    missionsByType,
    recentAchievements,
  ] = await Promise.all([
    pool.query('SELECT COUNT(*) as count FROM badges'),
    pool.query('SELECT COUNT(*) as count FROM badges WHERE isActive = TRUE'),
    pool.query('SELECT COUNT(*) as count FROM missions WHERE isActive = TRUE'),
    pool.query('SELECT COUNT(*) as count FROM missions'),
    pool.query('SELECT COUNT(*) as count FROM achievements'),
    pool.query('SELECT COUNT(*) as count FROM achievements WHERE earnedAt >= ?', [startOfMonth]),
    pool.query('SELECT COUNT(*) as count FROM user_missions'),
    pool.query('SELECT COUNT(*) as count FROM user_missions WHERE created_at >= ?', [startOfMonth]),
    pool.query(
      `SELECT AVG(score) as avgScore, MAX(score) as maxScore, COUNT(*) as totalUsers
       FROM leaderboards
       WHERE period = 'monthly' AND periodStart >= ?`,
      [startOfMonth]
    ),
    pool.query(
      `SELECT l.*, u.name, u.email, u.role, u.avatar
       FROM leaderboards l
       LEFT JOIN users u ON l.user_id = u.id
       WHERE l.period = 'monthly' AND l.periodStart >= ?
       ORDER BY l.score DESC
       LIMIT 10`,
      [startOfMonth]
    ),
    pool.query('SELECT category as _id, COUNT(*) as count FROM badges GROUP BY category'),
    pool.query('SELECT type as _id, COUNT(*) as count FROM missions GROUP BY type'),
    pool.query(
      `SELECT a.*, u.name as userName, u.email as userEmail,
              b.name as badgeName, b.icon as badgeIcon, b.tier as badgeTier, b.category as badgeCategory
       FROM achievements a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN badges b ON a.badge_id = b.id
       ORDER BY a.earnedAt DESC
       LIMIT 10`
    ),
  ]);

  const monthlyStats = leaderboardStats[0] || { avgScore: 0, maxScore: 0, totalUsers: 0 };

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalBadges: totalBadgesRow[0].count,
        activeBadges: activeBadgesRow[0].count,
        totalMissions: totalMissionsRow[0].count,
        activeMissions: activeMissionsRow[0].count,
        totalAchievements: totalAchievementsRow[0].count,
        monthlyAchievements: monthlyAchievementsRow[0].count,
        totalParticipants: totalParticipantsRow[0].count,
        monthlyParticipants: monthlyParticipantsRow[0].count,
      },
      monthlyStats,
      topPerformers,
      badgesByCategory,
      missionsByType,
      recentAchievements,
    },
  });
});
