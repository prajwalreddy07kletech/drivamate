const { validationResult } = require('express-validator');
const { ApiResponse } = require('../utils/ApiResponse');

function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return ApiResponse.error(res, 400, formatted[0].message, formatted);
  }
  next();
}

module.exports = { validateRequest };
