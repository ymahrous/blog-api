/**
 * Wraps an async route handler so any thrown/rejected error is
 * forwarded to Express's `next()` and handled centrally, instead of
 * needing a try/catch in every single controller function.
 */
const catchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = catchAsync;
