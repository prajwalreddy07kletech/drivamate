const NotificationModel = require('../models/Notification');
const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const { notifications, total } = await NotificationModel.findByRecipient(req.user.id, {
    page,
    limit,
  });

  return ApiResponse.success(res, 200, 'Notifications fetched', {
    notifications,
    pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

const markAsRead = asyncHandler(async (req, res, next) => {
  const notification = await NotificationModel.findById(req.params.id);
  if (!notification) {
    return next(new AppError('Notification not found.', 404));
  }
  if (Number(notification.recipient) !== Number(req.user.id)) {
    return next(new AppError('Not authorized to modify this notification.', 403));
  }

  const updated = await NotificationModel.markAsRead(notification.id);
  return ApiResponse.success(res, 200, 'Notification marked as read', { notification: updated });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await NotificationModel.markAllAsRead(req.user.id);
  return ApiResponse.success(res, 200, 'All notifications marked as read');
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
