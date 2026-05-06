/**
 * middleware/errorHandler.js
 */
"use strict";

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error("[Error]", err.message);
  const status = err.status || 500;
  res.status(status).json({
    error:   err.message || "Internal server error",
    status,
    path:    req.path,
    timestamp: new Date().toISOString(),
  });
}

module.exports = errorHandler;
