const errorHandler = (err, req, res, next) => {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  const code = err.code || (statusCode === 500 ? 'SERVER_ERROR' : 'ERROR');

  res.status(statusCode).json({
    error: {
      message,
      code,
    },
  });
};

module.exports = errorHandler;
