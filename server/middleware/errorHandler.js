const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error
  let error = {
    message: err.message || 'Internal Server Error',
    status: err.status || 500
  };

  // Sequelize validation errors
  if (err.name === 'SequelizeValidationError') {
    error.message = 'Validation Error';
    error.status = 400;
    error.details = err.errors.map(e => ({
      field: e.path,
      message: e.message,
      value: e.value
    }));
  }

  // Sequelize unique constraint errors
  if (err.name === 'SequelizeUniqueConstraintError') {
    error.message = 'Duplicate Entry';
    error.status = 409;
    error.details = err.errors.map(e => ({
      field: e.path,
      message: `${e.path} already exists`,
      value: e.value
    }));
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.message = 'Invalid token';
    error.status = 401;
  }

  if (err.name === 'TokenExpiredError') {
    error.message = 'Token expired';
    error.status = 401;
  }

  // Rate limit errors
  if (err.status === 429) {
    error.message = 'Too many requests';
    error.status = 429;
  }

  // OpenAI API errors
  if (err.name === 'OpenAIError') {
    error.message = 'AI service temporarily unavailable';
    error.status = 503;
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && error.status === 500) {
    error.message = 'Internal Server Error';
    error.details = undefined;
  }

  res.status(error.status).json({
    error: {
      message: error.message,
      status: error.status,
      details: error.details,
      timestamp: new Date().toISOString(),
      path: req.originalUrl
    }
  });
};

module.exports = { errorHandler };

