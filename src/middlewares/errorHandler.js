const ApiError = require('../utils/ApiError');

/**
 * Centralized error handler. Every controller either throws an
 * ApiError (or lets catchAsync forward a rejected promise here),
 * so this is the single place that decides the final JSON shape.
 */
function errorHandler(err, req, res, next) {
  let { statusCode, message } = err;

  // Postgres unique violation (e.g. duplicate email) -> friendly 409
  if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with this value already exists.';
  }

  // Postgres foreign key violation -> friendly 400
  if (err.code === '23503') {
    statusCode = 400;
    message = 'Related resource does not exist.';
  }

  if (!statusCode) statusCode = 500;
  if (!message || statusCode === 500) {
    message = err.isOperational ? err.message : 'Something went wrong on the server.';
  }

  if (process.env.NODE_ENV !== 'test') {
    if (statusCode === 500) {
      console.error('Unexpected error:', err);
    }
  }

  res.status(statusCode).json({
    status: 'error',
    message,
  });
}

function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found.`));
}

module.exports = { errorHandler, notFoundHandler };
