const jwt = require('jsonwebtoken');
const UserModel = require('../models/User');
const { AppError } = require('../utils/ApiResponse');

async function protect(req, res, next) {
  try {
    let token = '';
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await UserModel.findById(decoded.id);

    if (!user) {
      return next(new AppError('Account associated with this token no longer exists.', 401));
    }

    if (!user.isActive) {
      return next(new AppError('This account has been deactivated by the administrator.', 403));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please log in again.', 401));
    }
    return next(new AppError('Invalid authentication token.', 401));
  }
}

module.exports = { protect };
