const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (err.status >= 400 && err.status < 500) {
    statusCode = err.status; // e.g. 413 payload too large
  }

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(", ");
  }
  if (err.code === 11000) {
    statusCode = 400;
    message = `${Object.keys(err.keyValue)[0]} already exists`;
  }
  if (err.name === "CastError") {
    statusCode = 404;
    message = "Resource not found";
  }

  // Unexpected errors: log the real cause, but never show it to the client
  if (statusCode >= 500) {
    if (process.env.NODE_ENV !== "test") console.error(err);
    message = "Internal server error";
  }

  res.status(statusCode).json({ message });
};

module.exports = { notFound, errorHandler };