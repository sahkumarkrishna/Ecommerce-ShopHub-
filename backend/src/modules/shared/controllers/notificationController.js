const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const Notification = require('../../../models/Notification');

// @desc    Get my notifications
// @route   GET /api/v1/notifications
// @access  Private
exports.getNotifications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, isRead, type } = req.query;

  const conditions = ['recipient_id = ?'];
  const params = [req.user.id];
  if (isRead !== undefined) { conditions.push('isRead = ?'); params.push(isRead === 'true'); }
  if (type) { conditions.push('type = ?'); params.push(type); }

  const where = conditions.join(' AND ');
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(where, params, { orderBy: 'created_at DESC', limit: limitNum, offset: skip }),
    Notification.count(where, params),
    Notification.count('recipient_id = ? AND isRead = FALSE', [req.user.id]),
  ]);

  res.status(200).json({
    success: true,
    count: notifications.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    unreadCount,
    data: notifications,
  });
});

// @desc    Get unread count
// @route   GET /api/v1/notifications/unread-count
// @access  Private
exports.getUnreadCount = asyncHandler(async (req, res, next) => {
  const count = await Notification.count(
    'recipient_id = ? AND isRead = FALSE',
    [req.user.id]
  );

  res.status(200).json({ success: true, data: { unreadCount: count } });
});

// @desc    Mark notification as read
// @route   PUT /api/v1/notifications/:id/read
// @access  Private
exports.markAsRead = asyncHandler(async (req, res, next) => {
  const row = await Notification.findOne({ id: parseInt(req.params.id), recipient_id: req.user.id });

  if (!row) {
    return next(new ErrorResponse('Notification not found', 404));
  }

  await Notification.update(row.id, { isRead: true, readAt: new Date() });
  const notification = await Notification.findById(row.id);

  res.status(200).json({ success: true, data: notification });
});

// @desc    Mark all as read
// @route   PUT /api/v1/notifications/read-all
// @access  Private
exports.markAllAsRead = asyncHandler(async (req, res, next) => {
  await Notification.updateMany(
    { recipient_id: req.user.id, isRead: false },
    { isRead: true, readAt: new Date() }
  );

  res.status(200).json({ success: true, message: 'All notifications marked as read' });
});

// @desc    Delete notification
// @route   DELETE /api/v1/notifications/:id
// @access  Private
exports.deleteNotification = asyncHandler(async (req, res, next) => {
  const row = await Notification.findOne({
    id: parseInt(req.params.id),
    recipient_id: req.user.id,
  });

  if (!row) {
    return next(new ErrorResponse('Notification not found', 404));
  }

  await Notification.delete(row.id);

  res.status(200).json({ success: true, message: 'Notification deleted' });
});

// @desc    Delete all read notifications
// @route   DELETE /api/v1/notifications/read
// @access  Private
exports.deleteAllRead = asyncHandler(async (req, res, next) => {
  const result = await Notification.deleteMany({
    recipient_id: req.user.id,
    isRead: true,
  });

  res.status(200).json({
    success: true,
    message: `${result.affectedRows || result} notifications deleted`,
  });
});

// Helper: Create notification (used by other controllers)
exports.createNotification = async ({ recipient, sender, type, title, message, data, link }) => {
  return Notification.create({
    recipient_id: recipient,
    sender_id: sender,
    type,
    title,
    message,
    data: data || {},
    link,
  });
};
