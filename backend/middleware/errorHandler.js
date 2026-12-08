/**
 * Handles requests to unknown routes with a structured 404 JSON response.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global error handler registered last in the middleware pipeline.
 * Maps Mongoose database errors to clean JSON without exposing raw internals or stack traces.
 */
function errorHandler(err, _req, res, _next) {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: errors.join(', ') || 'Validation failed.',
      errors,
    });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0];
    const message =
      duplicateField === 'email'
        ? 'Email is already registered.'
        : duplicateField
          ? `Duplicate value for ${duplicateField}.`
          : 'Duplicate key error.';

    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'resource'} identifier.`,
    });
  }

  const statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (statusCode >= 500) {
    console.error('[ErrorHandler]', err.message);
    message = 'Internal server error';
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
