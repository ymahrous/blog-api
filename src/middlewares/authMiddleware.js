const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const { findUserById } = require('../models/userModel');
const catchAsync = require('../utils/catchAsync');

/**
 * Protects routes by requiring a valid `Authorization: Bearer <token>`
 * header. On success, attaches the authenticated user to `req.user`
 * so downstream handlers (and the ownership-check middleware) can use it.
 */
const authenticate = catchAsync(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please provide a valid Bearer token.');
  }

  const token = authHeader.split(' ')[1];

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Your session has expired. Please log in again.');
    }
    throw new ApiError(401, 'Invalid authentication token.');
  }

  const user = await findUserById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'The user belonging to this token no longer exists.');
  }

  req.user = user; // { id, name, email, created_at }
  next();
});

module.exports = authenticate;
