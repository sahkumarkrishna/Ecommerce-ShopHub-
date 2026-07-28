const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Campaign = require('../../../models/Campaign');
const User = require('../../../models/User');
const { getPool } = require('../../../config/db');

// @desc    Create campaign
// @route   POST /api/v1/campaigns
// @access  Private (Admin)
exports.createCampaign = asyncHandler(async (req, res, next) => {
  const { name, description, type, audience, content, schedule, offer } = req.body;

  if (!name || !type) {
    return next(new ErrorResponse('Name and type are required', 400));
  }

  const data = {
    name,
    description: description || null,
    type,
    audience_type: audience?.type || 'all',
    content_body: content?.body || '',
    content_subject: content?.subject || null,
    content_title: content?.title || null,
    createdBy_id: req.user.id,
  };

  if (schedule) {
    if (schedule.scheduledAt) data.schedule_scheduledAt = new Date(schedule.scheduledAt);
    if (schedule.timezone) data.schedule_timezone = schedule.timezone;
  }
  if (offer) {
    if (offer.code) data.offer_code = offer.code;
    if (offer.discountType) data.offer_discountType = offer.discountType;
    if (offer.discountValue) data.offer_discountValue = offer.discountValue;
    if (offer.minOrder) data.offer_minOrder = offer.minOrder;
    if (offer.maxDiscount) data.offer_maxDiscount = offer.maxDiscount;
    if (offer.validFrom) data.offer_validFrom = new Date(offer.validFrom);
    if (offer.validUntil) data.offer_validUntil = new Date(offer.validUntil);
  }

  const campaign = await Campaign.create(data);

  res.status(201).json({ success: true, data: campaign });
});

// @desc    Get all campaigns
// @route   GET /api/v1/campaigns
// @access  Private (Admin)
exports.getCampaigns = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, type, search, sort = '-created_at' } = req.query;

  const conditions = [];
  const params = [];
  if (status) { conditions.push('c.status = ?'); params.push(status); }
  if (type) { conditions.push('c.type = ?'); params.push(type); }
  if (search) {
    conditions.push('(c.name LIKE ? OR c.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const pool = getPool();
  const [campaigns] = await pool.query(
    `SELECT c.*, u.name as creator_name, u.email as creator_email
     FROM campaigns c
     LEFT JOIN users u ON c.createdBy_id = u.id
     ${whereClause}
     ORDER BY c.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );
  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM campaigns c ${whereClause}`,
    params
  );
  const total = countResult[0].count;

  const data = campaigns.map(c => ({
    ...c,
    createdBy: c.createdBy_id ? { _id: c.createdBy_id, name: c.creator_name, email: c.creator_email } : null,
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data,
  });
});

// @desc    Get single campaign
// @route   GET /api/v1/campaigns/:id
// @access  Private (Admin)
exports.getCampaign = asyncHandler(async (req, res, next) => {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT c.*, u.name as creator_name, u.email as creator_email
     FROM campaigns c
     LEFT JOIN users u ON c.createdBy_id = u.id
     WHERE c.id = ?`,
    [req.params.id]
  );
  const campaign = rows[0] || null;
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }
  campaign.createdBy = campaign.createdBy_id ? { _id: campaign.createdBy_id, name: campaign.creator_name, email: campaign.creator_email } : null;
  res.status(200).json({ success: true, data: campaign });
});

// @desc    Update campaign
// @route   PUT /api/v1/campaigns/:id
// @access  Private (Admin)
exports.updateCampaign = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  if (campaign.status === 'running') {
    return next(new ErrorResponse('Cannot edit a running campaign. Pause it first.', 400));
  }

  const { name, description, type, status } = req.body;
  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (type !== undefined) updateData.type = type;
  if (status !== undefined) updateData.status = status;

  const updated = await Campaign.update(campaign.id, updateData);

  res.status(200).json({ success: true, data: updated });
});

// @desc    Delete campaign
// @route   DELETE /api/v1/campaigns/:id
// @access  Private (Admin)
exports.deleteCampaign = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  if (campaign.status === 'running') {
    return next(new ErrorResponse('Cannot delete a running campaign. Cancel it first.', 400));
  }

  await Campaign.delete(campaign.id);
  res.status(200).json({ success: true, message: 'Campaign deleted' });
});

// @desc    Schedule campaign
// @route   PUT /api/v1/campaigns/:id/schedule
// @access  Private (Admin)
exports.scheduleCampaign = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  const { scheduledAt, timezone } = req.body;

  const scheduleDate = scheduledAt ? new Date(scheduledAt) : new Date();

  const updated = await Campaign.update(campaign.id, {
    status: 'scheduled',
    schedule_scheduledAt: scheduleDate,
    schedule_timezone: timezone || 'Asia/Kolkata',
  });

  res.status(200).json({ success: true, data: updated });
});

// @desc    Pause campaign
// @route   PUT /api/v1/campaigns/:id/pause
// @access  Private (Admin)
exports.pauseCampaign = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  if (campaign.status !== 'running' && campaign.status !== 'scheduled') {
    return next(new ErrorResponse(`Cannot pause campaign in ${campaign.status} status`, 400));
  }

  const updated = await Campaign.update(campaign.id, { status: 'paused' });

  res.status(200).json({ success: true, data: updated });
});

// @desc    Resume campaign
// @route   PUT /api/v1/campaigns/:id/resume
// @access  Private (Admin)
exports.resumeCampaign = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  if (campaign.status !== 'paused') {
    return next(new ErrorResponse('Only paused campaigns can be resumed', 400));
  }

  const updated = await Campaign.update(campaign.id, {
    status: 'running',
    schedule_startedAt: campaign.schedule_startedAt || new Date(),
  });

  res.status(200).json({ success: true, data: updated });
});

// @desc    Complete campaign
// @route   PUT /api/v1/campaigns/:id/complete
// @access  Private (Admin)
exports.completeCampaign = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  if (campaign.status !== 'running' && campaign.status !== 'paused') {
    return next(new ErrorResponse(`Cannot complete campaign in ${campaign.status} status`, 400));
  }

  const updated = await Campaign.update(campaign.id, {
    status: 'completed',
    schedule_completedAt: new Date(),
  });

  res.status(200).json({ success: true, data: updated });
});

// @desc    Get campaign stats
// @route   GET /api/v1/campaigns/:id/stats
// @access  Private (Admin)
exports.getCampaignStats = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  const stats = campaign.stats;
  const totalTarget = campaign.audience.type === 'custom'
    ? campaign.audience.customRecipients.length
    : campaign.audience.estimatedReach || 0;

  const openRate = stats.sent > 0 ? ((stats.opened / stats.sent) * 100).toFixed(2) : 0;
  const clickRate = stats.opened > 0 ? ((stats.clicked / stats.opened) * 100).toFixed(2) : 0;
  const bounceRate = stats.sent > 0 ? ((stats.bounced / stats.sent) * 100).toFixed(2) : 0;
  const deliveryRate = stats.sent > 0 ? ((stats.delivered / stats.sent) * 100).toFixed(2) : 0;

  res.status(200).json({
    success: true,
    data: {
      campaign: campaign._id,
      name: campaign.name,
      status: campaign.status,
      totalTarget,
      stats: {
        sent: stats.sent,
        delivered: stats.delivered,
        opened: stats.opened,
        clicked: stats.clicked,
        bounced: stats.bounced,
        unsubscribed: stats.unsubscribed,
        failed: stats.failed,
      },
      rates: {
        deliveryRate: parseFloat(deliveryRate),
        openRate: parseFloat(openRate),
        clickRate: parseFloat(clickRate),
        bounceRate: parseFloat(bounceRate),
      },
    },
  });
});

// @desc    Get campaigns targeting current user
// @route   GET /api/v1/campaigns/my
// @access  Private (All roles)
exports.getMyCampaigns = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, status, sort = '-created_at' } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const orderBy = sort.startsWith('-') ? `${sort.slice(1)} DESC` : `${sort} ASC`;

  const userId = req.user.id;
  const userRole = req.user.role;
  const userState = req.user.address?.state;
  const userCity = req.user.address?.city;

  const pool = getPool();

  let statusCondition = "c.status IN ('running', 'completed')";
  const params = [];
  if (status) {
    statusCondition = 'c.status = ?';
    params.push(status);
  }

  const [campaigns] = await pool.query(
    `SELECT c.id, c.name, c.description, c.type, c.status, c.audience_type,
      c.content_body, c.content_subject, c.content_title,
      c.schedule_scheduledAt, c.schedule_startedAt, c.schedule_completedAt, c.schedule_timezone,
      c.stats_sent, c.stats_delivered, c.stats_opened, c.stats_clicked,
      c.offer_code, c.offer_discountType, c.offer_discountValue,
      c.createdBy_id, c.created_at
     FROM campaigns c
     WHERE ${statusCondition}
       AND (c.audience_type = 'all')
     ORDER BY c.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [limitNum, offset]
  );

  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM campaigns c
     WHERE ${statusCondition}
       AND (c.audience_type = 'all')`,
    []
  );
  const total = countResult[0].count;

  res.status(200).json({
    success: true,
    count: campaigns.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: campaigns,
  });
});

// @desc    Track delivery/open/click
// @route   PUT /api/v1/campaigns/:id/track
// @access  Public (for tracking pixels/links)
exports.trackDelivery = asyncHandler(async (req, res, next) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    return next(new ErrorResponse('Campaign not found', 404));
  }

  const { event } = req.body;
  if (!event || !['sent', 'delivered', 'opened', 'clicked', 'bounced', 'unsubscribed', 'failed'].includes(event)) {
    return next(new ErrorResponse('Valid event type is required', 400));
  }

  const stats = typeof campaign.stats === 'string' ? JSON.parse(campaign.stats) : (campaign.stats || {});
  stats[event] = (stats[event] || 0) + 1;

  const updated = await Campaign.update(campaign.id, { stats });

  res.status(200).json({ success: true, data: { event, stats: updated.stats } });
});

// @desc    Get campaign list with aggregate overview
// @route   GET /api/v1/campaigns/stats/overview
// @access  Private (Admin)
exports.getCampaignOverview = asyncHandler(async (req, res, next) => {
  const pool = getPool();

  const [statusCounts] = await pool.query(
    'SELECT status as _id, COUNT(*) as count FROM campaigns GROUP BY status'
  );
  const [typeCounts] = await pool.query(
    'SELECT type as _id, COUNT(*) as count FROM campaigns GROUP BY type'
  );
  const [totalStatsResult] = await pool.query(
    `SELECT
       COUNT(*) as totalCampaigns,
       IFNULL(SUM(JSON_EXTRACT(stats, '$.sent')), 0) as totalSent,
       IFNULL(SUM(JSON_EXTRACT(stats, '$.delivered')), 0) as totalDelivered,
       IFNULL(SUM(JSON_EXTRACT(stats, '$.opened')), 0) as totalOpened,
       IFNULL(SUM(JSON_EXTRACT(stats, '$.clicked')), 0) as totalClicked,
       IFNULL(SUM(JSON_EXTRACT(stats, '$.bounced')), 0) as totalBounced,
       IFNULL(SUM(JSON_EXTRACT(stats, '$.unsubscribed')), 0) as totalUnsubscribed,
       IFNULL(SUM(JSON_EXTRACT(stats, '$.failed')), 0) as totalFailed
     FROM campaigns`
  );
  const totalStats = totalStatsResult;

  res.status(200).json({
    success: true,
    data: {
      statusCounts,
      typeCounts,
      aggregate: totalStats[0] || {
        totalCampaigns: 0,
        totalSent: 0,
        totalDelivered: 0,
        totalOpened: 0,
        totalClicked: 0,
        totalBounced: 0,
        totalUnsubscribed: 0,
        totalFailed: 0,
      },
    },
  });
});
