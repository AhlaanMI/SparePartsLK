const Joi = require("joi");

/**
 * Cart Validation Schemas
 */

const addItemSchema = Joi.object({
  productId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.empty": "Product ID is required",
      "string.pattern.base": "Invalid product ID format",
    }),
  quantity: Joi.number().integer().min(1).max(99).default(1).messages({
    "number.base": "Quantity must be a number",
    "number.integer": "Quantity must be a whole number",
    "number.min": "Quantity must be at least 1",
    "number.max": "Maximum quantity is 99",
  }),
  vehicleId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .allow(null)
    .messages({
      "string.pattern.base": "Invalid vehicle ID format",
    }),
});

const updateQuantitySchema = Joi.object({
  quantity: Joi.number().integer().min(0).max(99).required().messages({
    "number.base": "Quantity must be a number",
    "number.integer": "Quantity must be a whole number",
    "number.min": "Quantity cannot be negative",
    "number.max": "Maximum quantity is 99",
    "any.required": "Quantity is required",
  }),
});

const applyCouponSchema = Joi.object({
  couponCode: Joi.string().trim().uppercase().min(3).max(20).required().messages({
    "string.empty": "Coupon code is required",
    "string.min": "Coupon code must be at least 3 characters",
    "string.max": "Coupon code cannot exceed 20 characters",
  }),
});

const mergeCartSchema = Joi.object({
  sessionId: Joi.string().trim().messages({
    "string.empty": "Session ID is required",
  }),
});

module.exports = {
  addItemSchema,
  updateQuantitySchema,
  applyCouponSchema,
  mergeCartSchema,
};
