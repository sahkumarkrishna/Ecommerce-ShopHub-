const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Visit = require('../../../models/Visit');

// @desc    Get all visits for the logged-in FSO
// @route   GET /api/v1/fso/visits
// @access  Private (field_sales_officer)
exports.getVisits = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, search, visitType, outcome, from, to } = req.query;

  const query = { fieldSalesOfficer_id: req.user.id };
  if (visitType) query.visitType = visitType;
  if (outcome) query.outcome = outcome;
  if (search) {
    query.$or = [
      { customerName: { $regex: search } },
      { location: { $regex: search } },
    ];
  }
  if (from || to) {
    query.visitDate = {};
    if (from) query.visitDate.$gte = new Date(from);
    if (to) query.visitDate.$lte = new Date(to);
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const [visits, total] = await Promise.all([
    Visit.find(query, { orderBy: 'created_at DESC', limit: limitNum, offset }),
    Visit.count(query),
  ]);

  res.status(200).json({
    success: true,
    count: visits.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: visits,
  });
});

// @desc    Get visit stats for the logged-in FSO
// @route   GET /api/v1/fso/visits/stats
// @access  Private (field_sales_officer)
exports.getVisitStats = asyncHandler(async (req, res, next) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [todayCount, totalVisits, successfulToday, revenueResult] = await Promise.all([
    Visit.count('fieldSalesOfficer_id = ? AND visitDate >= ?', [req.user.id, today]),
    Visit.count('fieldSalesOfficer_id = ?', [req.user.id]),
    Visit.count('fieldSalesOfficer_id = ? AND visitDate >= ? AND outcome = ?', [req.user.id, today, 'successful']),
    Visit.pool.query(
      'SELECT COALESCE(SUM(orderAmount), 0) AS total FROM visits WHERE fieldSalesOfficer_id = ?',
      [req.user.id]
    ),
  ]);

  res.status(200).json({
    success: true,
    data: {
      todayVisits: todayCount,
      totalVisits,
      successfulToday,
      totalRevenue: revenueResult[0][0]?.total || 0,
    },
  });
});

// @desc    Get a single visit
// @route   GET /api/v1/fso/visits/:id
// @access  Private (field_sales_officer)
exports.getVisit = asyncHandler(async (req, res, next) => {
  const visit = await Visit.findOne('id = ? AND fieldSalesOfficer_id = ?', [req.params.id, req.user.id]);
  if (!visit) return next(new ErrorResponse('Visit not found', 404));
  res.status(200).json({ success: true, data: visit });
});

// @desc    Create a visit
// @route   POST /api/v1/fso/visits
// @access  Private (field_sales_officer)
exports.createVisit = asyncHandler(async (req, res, next) => {
  const { customerName, customerPhone, location, visitType, outcome, notes, orderAmount } = req.body;

  if (!customerName || !customerName.trim()) {
    return next(new ErrorResponse('Customer name is required', 400));
  }
  if (!location || !location.trim()) {
    return next(new ErrorResponse('Location is required', 400));
  }

  const now = new Date();
  const visit = await Visit.create({
    fieldSalesOfficer_id: req.user.id,
    customerName: customerName.trim(),
    customerPhone: customerPhone?.trim() || '',
    location: location.trim(),
    visitType: visitType || 'sales',
    outcome: outcome || 'successful',
    notes: notes?.trim() || '',
    orderAmount: orderAmount || 0,
    visitDate: now,
    visitTime: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
  });

  res.status(201).json({ success: true, data: visit });
});

// @desc    Update a visit
// @route   PUT /api/v1/fso/visits/:id
// @access  Private (field_sales_officer)
exports.updateVisit = asyncHandler(async (req, res, next) => {
  const visit = await Visit.findOne('id = ? AND fieldSalesOfficer_id = ?', [req.params.id, req.user.id]);
  if (!visit) return next(new ErrorResponse('Visit not found', 404));

  const allowed = ['customerName', 'customerPhone', 'location', 'visitType', 'outcome', 'notes', 'orderAmount'];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  if (!Object.keys(updates).length) {
    return res.status(200).json({ success: true, data: visit });
  }

  const updatedVisit = await Visit.update(visit.id, updates);
  res.status(200).json({ success: true, data: updatedVisit });
});

// @desc    Delete a visit
// @route   DELETE /api/v1/fso/visits/:id
// @access  Private (field_sales_officer)
exports.deleteVisit = asyncHandler(async (req, res, next) => {
  const visit = await Visit.findOne('id = ? AND fieldSalesOfficer_id = ?', [req.params.id, req.user.id]);
  if (!visit) return next(new ErrorResponse('Visit not found', 404));
  await Visit.delete(visit.id);
  res.status(200).json({ success: true, message: 'Visit deleted' });
});
