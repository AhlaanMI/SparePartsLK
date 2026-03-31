const ApiError = require("../utils/ApiError");

/**
 * Validation Middleware Factory
 *
 * Creates middleware that validates request data against Joi schemas.
 * Supports validation of body, query, or params.
 *
 * @param {Object} schema - Joi validation schema
 * @param {string} source - Data source: "body" (default), "query", or "params"
 */
const validate = (schema, source = "body") => {
  return (req, res, next) => {
    const dataToValidate = req[source];

    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const message = error.details.map((d) => d.message).join(". ");
      return next(ApiError.badRequest(message));
    }

    // Replace request data with validated/sanitized values
    req[source] = value;
    next();
  };
};

module.exports = validate;
