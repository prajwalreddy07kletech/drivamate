const multer = require('multer');
const { ApiResponse } = require('../utils/ApiResponse');

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

function notFoundHandler(req, res) {
  return ApiResponse.error(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the maximum allowed size of 5 MB.';
    }
  } else if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    if (message.includes('uq_users_email')) {
      message = 'An account with this email already exists.';
    } else if (message.includes('uq_vehicles_reg')) {
      message = 'A vehicle with this registration number already exists.';
    } else if (message.includes('uq_drivers_license')) {
      message = 'A driver with this driving licence number already exists.';
    } else if (message.includes('uq_reviews_booking')) {
      message = 'A review has already been submitted for this booking.';
    } else {
      message = 'Duplicate record already exists.';
    }
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 400;
    message = 'Referenced record does not exist.';
  } else if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || err.code === 'WARN_DATA_TRUNCATED') {
    statusCode = 400;
    message = 'Invalid field value or constraint violation.';
  }

  if (process.env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error('[DriveMate MySQL Error]', err);
  }

  return ApiResponse.error(res, statusCode, message, err.errors);
}

module.exports = {
  asyncHandler,
  notFoundHandler,
  errorHandler,
};
