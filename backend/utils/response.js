/**
 * Response Utilities
 *
 * Standardized response formatters for consistent API responses.
 */

/**
 * Success response
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Success message
 * @param {*} data - Response data
 */
const successResponse = (res, statusCode = 200, message = "Success", data = null) => {
  const response = {
    success: true,
    message,
  };

  if (data !== null) {
    response.data = data;
  }

  return res.status(statusCode).json(response);
};

/**
 * Paginated response
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Success message
 * @param {Object} result - Object with data and pagination properties
 */
const paginatedResponse = (res, statusCode = 200, message = "Success", result = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data: result.data || [],
    pagination: result.pagination || {},
  });
};

module.exports = { successResponse, paginatedResponse };
