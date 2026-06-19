/**
 * Lightweight error class carrying an HTTP status code so the central
 * error handler can respond with the right code/message without each
 * controller needing to know about res.status() formatting.
 */
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // distinguishes expected errors from bugs
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
