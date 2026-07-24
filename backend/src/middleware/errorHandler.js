const ErrorResponse = require('../utils/errorResponse');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  if (err.code === 'ER_NO_SUCH_TABLE') {
    const message = 'Database table not found';
    error = new ErrorResponse(message, 500);
  }

  if (err.code === 'ER_DUP_ENTRY') {
    const message = 'Duplicate entry - resource already exists';
    error = new ErrorResponse(message, 400);
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    const message = 'Referenced resource not found';
    error = new ErrorResponse(message, 404);
  }

  if (err.code === 'ER_BAD_FIELD_ERROR') {
    const message = 'Invalid field reference';
    error = new ErrorResponse(message, 400);
  }

  if (err.code === 'ECONNREFUSED') {
    const message = 'Database connection refused';
    error = new ErrorResponse(message, 500);
  }

  if (err.name === 'JsonWebTokenError') {
    const message = 'Not authorized, token failed';
    error = new ErrorResponse(message, 401);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired, please login again';
    error = new ErrorResponse(message, 401);
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    const message = 'File too large';
    error = new ErrorResponse(message, 400);
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    const message = 'Unexpected file field';
    error = new ErrorResponse(message, 400);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
