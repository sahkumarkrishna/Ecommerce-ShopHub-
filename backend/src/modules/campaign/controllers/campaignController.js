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

  if (!name || !type || !content || !content.body) {
    return next(new ErrorResponse('Name, type, and content body are required', 400));
  }

  const campaign = await Campaign.create({
    name,
    description,
    type,
    audience: audience || { type: 'all' },
    content,
    schedule,
    offer,
    createdBy: req.user.id,
  });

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

  const allowedUpdates = ['name', 'description', 'type', 'audience', 'content', 'schedule', 'offer'];
  const updateData = {};
  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  });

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
  if (!scheduledAt) {
    return next(new ErrorResponse('scheduledAt is required', 400));
  }

  const scheduleDate = new Date(scheduledAt);
  if (scheduleDate <= new Date()) {
    return next(new ErrorResponse('Scheduled time must be in the future', 400));
  }

  const schedule = typeof campaign.schedule === 'string' ? JSON.parse(campaign.schedule) : (campaign.schedule || {});
  schedule.scheduledAt = scheduleDate;
  if (timezone) schedule.timezone = timezone;

  const updated = await Campaign.update(campaign.id, { status: 'scheduled', schedule });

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

  const schedule = typeof campaign.schedule === 'string' ? JSON.parse(campaign.schedule) : (campaign.schedule || {});
  if (!schedule.startedAt) {
    schedule.startedAt = new Date();
  }

  const updated = await Campaign.update(campaign.id, { status: 'running', schedule });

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

  const schedule = typeof campaign.schedule === 'string' ? JSON.parse(campaign.schedule) : (campaign.schedule || {});
  schedule.completedAt = new Date();

  const updated = await Campaign.update(campaign.id, { status: 'completed', schedule });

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
    `SELECT c.id, c.name, c.description, c.type, c.content, c.subject, c.offer, c.stats, c.status, c.schedule, c.completed_at, c.created_at
     FROM campaigns c
     WHERE ${statusCondition}
       AND (c.audience_type = 'all'
         OR JSON_CONTAINS(c.audience_filters_roles, ?)
         OR JSON_CONTAINS(c.audience_filters_states, ?)
         OR JSON_CONTAINS(c.audience_filters_cities, ?)
         OR JSON_CONTAINS(c.audience_custom_recipients, ?))
     ORDER BY c.${orderBy.split(' ')[0]} ${orderBy.split(' ')[1] || 'DESC'}
     LIMIT ? OFFSET ?`,
    [JSON.stringify(userRole), JSON.stringify(userState), JSON.stringify(userCity), JSON.stringify(userId), limitNum, offset]
  );

  const [countResult] = await pool.query(
    `SELECT COUNT(*) as count FROM campaigns c
     WHERE ${statusCondition}
       AND (c.audience_type = 'all'
         OR JSON_CONTAINS(c.audience_filters_roles, ?)
         OR JSON_CONTAINS(c.audience_filters_states, ?)
         OR JSON_CONTAINS(c.audience_filters_cities, ?)
         OR JSON_CONTAINS(c.audience_custom_recipients, ?))`,
    [JSON.stringify(userRole), JSON.stringify(userState), JSON.stringify(userCity), JSON.stringify(userId)]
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
