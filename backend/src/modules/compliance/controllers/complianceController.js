const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Verification = require('../../../models/Verification');
const AuditLog = require('../../../models/AuditLog');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

exports.submitVerification = asyncHandler(async (req, res, next) => {
  const { type, value, documentUrl, expiresAt, metadata } = req.body;

  if (!type) {
    return next(new ErrorResponse('Verification type is required', 400));
  }

  const validTypes = ['otp_phone', 'otp_email', 'gst', 'pan', 'cin', 'msme', 'iso', 'fssai', 'drug_license', 'trade_license', 'aadhaar', 'digital_signature', 'email', 'phone'];
  if (!validTypes.includes(type)) {
    return next(new ErrorResponse('Invalid verification type', 400));
  }

  const existing = await Verification.findOne('user = ? AND type = ? AND status IN (?, ?)', [req.user.id, type, 'pending', 'submitted']);

  if (existing) {
    if (type.startsWith('otp_') && existing.attempts < existing.maxAttempts) {
      return next(new ErrorResponse('A verification of this type is already in progress', 400));
    }
    if (!type.startsWith('otp_')) {
      return next(new ErrorResponse('A verification of this type is already pending or submitted', 400));
    }
  }

  const verification = await Verification.create({
    user: req.user.id,
    type,
    value,
    documentUrl,
    expiresAt,
    metadata,
    status: documentUrl ? 'submitted' : 'pending',
  });

  res.status(201).json({ success: true, data: verification });
});

exports.getMyVerifications = asyncHandler(async (req, res, next) => {
  const { status, type, sort = '-created_at' } = req.query;

  const conditions = ['user = ?'];
  const params = [req.user.id];
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (type) { conditions.push('type = ?'); params.push(type); }

  const whereClause = conditions.join(' AND ');
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const verifications = await Verification.find(whereClause, params, { orderBy });

  res.status(200).json({
    success: true,
    count: verifications.length,
    data: verifications,
  });
});

exports.getAllVerifications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, type, user, search, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (status) { conditions.push('v.status = ?'); params.push(status); }
  if (type) { conditions.push('v.type = ?'); params.push(type); }

  if (search) {
    conditions.push('(u.name LIKE ? OR u.email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  let userJoin = '';
  if (user) { conditions.push('v.user = ?'); params.push(user); }
  if (search) {
    userJoin = ' LEFT JOIN users u ON v.user = u.id';
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [verifications] = await pool.query(
    `SELECT v.* FROM verifications v${userJoin} ${whereClause} ORDER BY v.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'} LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM verifications v${userJoin} ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const enrichedVerifications = await Promise.all(verifications.map(async (v) => {
    const [verUser] = v.user ? await pool.query('SELECT id, name, email, phone, role FROM users WHERE id = ?', [v.user]) : [[]];
    const [verBy] = v.verifiedBy ? await pool.query('SELECT id, name, email FROM users WHERE id = ?', [v.verifiedBy]) : [[]];
    return {
      ...v,
      user: verUser[0] || null,
      verifiedBy: verBy[0] || null,
    };
  }));

  res.status(200).json({
    success: true,
    count: enrichedVerifications.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enrichedVerifications,
  });
});

exports.verifyDocument = asyncHandler(async (req, res, next) => {
  const { status, rejectionReason } = req.body;

  if (!status || !['verified', 'rejected'].includes(status)) {
    return next(new ErrorResponse('Status must be either verified or rejected', 400));
  }

  const verification = await Verification.findById(req.params.id);

  if (!verification) {
    return next(new ErrorResponse('Verification not found', 404));
  }

  if (!['pending', 'submitted'].includes(verification.status)) {
    return next(new ErrorResponse('Only pending or submitted verifications can be verified', 400));
  }

  if (status === 'rejected' && !rejectionReason) {
    return next(new ErrorResponse('Rejection reason is required', 400));
  }

  const updateData = {
    status,
    verifiedBy: req.user.id,
    verifiedAt: new Date(),
  };

  if (status === 'rejected') {
    updateData.rejectionReason = rejectionReason;
  }

  await Verification.update(verification.id, updateData);

  await AuditLog.create({
    user: req.user.id,
    action: `verification_${status}`,
    entity: 'Verification',
    entityId: verification.id,
    oldValue: { status: verification.status },
    newValue: { status, rejectionReason },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    metadata: { verificationType: verification.type },
  });

  const updatedVerification = await Verification.findById(verification.id);
  res.status(200).json({ success: true, data: updatedVerification });
});

exports.getVerificationStats = asyncHandler(async (req, res, next) => {
  const pool = getPool();

  const [byType] = await pool.query(
    'SELECT type as _id, COUNT(*) as count FROM verifications GROUP BY type ORDER BY count DESC'
  );

  const [byStatus] = await pool.query(
    'SELECT status as _id, COUNT(*) as count FROM verifications GROUP BY status'
  );

  const [recentRows] = await pool.query(
    'SELECT v.* FROM verifications v ORDER BY v.created_at DESC LIMIT 10'
  );

  const recent = await Promise.all(recentRows.map(async (v) => {
    const [verUser] = v.user ? await pool.query('SELECT id, name, email FROM users WHERE id = ?', [v.user]) : [[]];
    const [verBy] = v.verifiedBy ? await pool.query('SELECT id, name, email FROM users WHERE id = ?', [v.verifiedBy]) : [[]];
    return { ...v, user: verUser[0] || null, verifiedBy: verBy[0] || null };
  }));

  res.status(200).json({
    success: true,
    data: { byType, byStatus, recent },
  });
});

exports.getAuditLogs = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, user, entity, action, startDate, endDate, status, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (user) { conditions.push('a.user = ?'); params.push(user); }
  if (entity) { conditions.push('a.entity = ?'); params.push(entity); }
  if (action) { conditions.push('a.action = ?'); params.push(action); }
  if (status) { conditions.push('a.status = ?'); params.push(status); }
  if (startDate) { conditions.push('a.created_at >= ?'); params.push(new Date(startDate)); }
  if (endDate) { conditions.push('a.created_at <= ?'); params.push(new Date(endDate)); }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [logs] = await pool.query(
    `SELECT a.* FROM audit_logs a ${whereClause} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM audit_logs a ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const enrichedLogs = await Promise.all(logs.map(async (log) => {
    const [logUser] = log.user ? await pool.query('SELECT id, name, email, role FROM users WHERE id = ?', [log.user]) : [[]];
    return { ...log, user: logUser[0] || null };
  }));

  res.status(200).json({
    success: true,
    count: enrichedLogs.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: enrichedLogs,
  });
});

exports.getAuditLogById = asyncHandler(async (req, res, next) => {
  const log = await AuditLog.findById(req.params.id);

  if (!log) {
    return next(new ErrorResponse('Audit log not found', 404));
  }

  const pool = getPool();
  let logUser = null;
  if (log.user) {
    const [rows] = await pool.query('SELECT id, name, email, role FROM users WHERE id = ?', [log.user]);
    logUser = rows[0] || null;
  }

  res.status(200).json({ success: true, data: { ...log, user: logUser } });
});

exports.createAuditLog = asyncHandler(async (req, res, next) => {
  const { action, entity, entityId, oldValue, newValue, status: logStatus, metadata } = req.body;

  if (!action || !entity) {
    return next(new ErrorResponse('Action and entity are required', 400));
  }

  const log = await AuditLog.create({
    user: req.user.id,
    action,
    entity,
    entityId,
    oldValue,
    newValue,
    status: logStatus || 'success',
    metadata,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(201).json({ success: true, data: log });
});

exports.getDocumentExpiryAlerts = asyncHandler(async (req, res, next) => {
  const { days = 30, status = 'verified' } = req.query;
  const pool = getPool();
  const daysNum = parseInt(days, 10);
  const now = new Date();
  const futureDate = new Date(now.getTime() + daysNum * 24 * 60 * 60 * 1000);

  const expiringConditions = ['v.expiresAt IS NOT NULL', 'v.expiresAt <= ?', 'v.expiresAt >= ?'];
  const expiringParams = [futureDate, now];
  if (status) { expiringConditions.push('v.status = ?'); expiringParams.push(status); }

  const [expiringSoon] = await pool.query(
    `SELECT v.* FROM verifications v WHERE ${expiringConditions.join(' AND ')} ORDER BY v.expiresAt ASC`,
    expiringParams
  );

  const enrichedExpiring = await Promise.all(expiringSoon.map(async (v) => {
    const [verUser] = v.user ? await pool.query('SELECT id, name, email, phone FROM users WHERE id = ?', [v.user]) : [[]];
    return { ...v, user: verUser[0] || null };
  }));

  const [expiredRows] = await pool.query(
    `SELECT v.* FROM verifications v WHERE v.expiresAt IS NOT NULL AND v.expiresAt < ? AND v.status = 'verified' ORDER BY v.expiresAt ASC`,
    [now]
  );

  const enrichedExpired = await Promise.all(expiredRows.map(async (v) => {
    const [verUser] = v.user ? await pool.query('SELECT id, name, email, phone FROM users WHERE id = ?', [v.user]) : [[]];
    return { ...v, user: verUser[0] || null };
  }));

  res.status(200).json({
    success: true,
    data: {
      expiringSoon: enrichedExpiring,
      expired: enrichedExpired,
    },
  });
});

exports.getComplianceDashboard = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const now = new Date();
  const future30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [totalResult] = await pool.query('SELECT COUNT(*) as count FROM verifications');
  const [verifiedResult] = await pool.query("SELECT COUNT(*) as count FROM verifications WHERE status = 'verified'");
  const [pendingResult] = await pool.query("SELECT COUNT(*) as count FROM verifications WHERE status IN ('pending', 'submitted')");
  const [rejectedResult] = await pool.query("SELECT COUNT(*) as count FROM verifications WHERE status = 'rejected'");
  const [expiringResult] = await pool.query(
    "SELECT COUNT(*) as count FROM verifications WHERE status = 'verified' AND expiresAt IS NOT NULL AND expiresAt <= ? AND expiresAt >= ?",
    [future30Days, now]
  );
  const [expiredResult] = await pool.query(
    "SELECT COUNT(*) as count FROM verifications WHERE status = 'verified' AND expiresAt IS NOT NULL AND expiresAt < ?",
    [now]
  );

  const [recentActivity] = await pool.query(
    'SELECT a.* FROM audit_logs a ORDER BY a.created_at DESC LIMIT 10'
  );

  const enrichedRecent = await Promise.all(recentActivity.map(async (log) => {
    const [logUser] = log.user ? await pool.query('SELECT id, name, email FROM users WHERE id = ?', [log.user]) : [[]];
    return { ...log, user: logUser[0] || null };
  }));

  const [byType] = await pool.query(
    'SELECT type as _type, status as _status, COUNT(*) as count FROM verifications GROUP BY type, status'
  );

  const [totalUsersResult] = await pool.query('SELECT COUNT(*) as count FROM users');
  const totalUsers = totalUsersResult[0].count;

  const [verifiedUsersResult] = await pool.query("SELECT COUNT(DISTINCT user) as count FROM verifications WHERE status = 'verified'");
  const verifiedUsers = verifiedUsersResult[0].count;

  const verificationRate = totalUsers > 0 ? ((verifiedUsers / totalUsers) * 100).toFixed(1) : 0;

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalVerifications: totalResult[0].count,
        verifiedCount: verifiedResult[0].count,
        pendingCount: pendingResult[0].count,
        rejectedCount: rejectedResult[0].count,
        expiringIn30Days: expiringResult[0].count,
        expired: expiredResult[0].count,
        verificationRate: parseFloat(verificationRate),
      },
      byType,
      recentActivity: enrichedRecent,
    },
  });
});
