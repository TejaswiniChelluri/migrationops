const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  const isSafeClientError = error.isOperational === true && statusCode < 500;

  const response = {
    success: false,
    statusCode,
    message: isSafeClientError
      ? error.message
      : statusCode < 500 ? "Request failed" : "Internal server error"
  };

  if (isSafeClientError && error.details !== undefined) {
    response.details = error.details;
  }

  if (statusCode >= 500) {
    console.error("Request failed with an internal error");
  }

  return res.status(statusCode).json(response);
};

module.exports = errorHandler;
