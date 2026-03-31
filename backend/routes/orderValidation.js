const Joi = require("joi");
const { ORDER_STATUS, PAYMENT_METHOD } = require("../utils/constants");

/**
 * Order Validation Schemas
 */

const shippingAddressSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required().messages({
    "string.empty": "Full name is required",
    "string.min": "Full name must be at least 2 characters",
  }),
  phone: Joi.string()
    .trim()
    .pattern(/^[0-9+\-\s()]+$/)
    .required()
    .messages({
      "string.empty": "Phone number is required",
      "string.pattern.base": "Please provide a valid phone number",
    }),
  street: Joi.string().trim().min(5).max(200).required().messages({
    "string.empty": "Street address is required",
  }),
  city: Joi.string().trim().min(2).max(100).required().messages({
    "string.empty": "City is required",
  }),
  district: Joi.string().trim().min(2).max(100).required().messages({
    "string.empty": "District is required",
  }),
  postalCode: Joi.string().trim().max(10),
  landmark: Joi.string().trim().max(200),
});

const createOrderSchema = Joi.object({
  shippingAddress: shippingAddressSchema.required(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PAYMENT_METHOD))
    .default(PAYMENT_METHOD.CASH_ON_DELIVERY)
    .messages({
      "any.only": "Invalid payment method",
    }),
  customerNotes: Joi.string().trim().max(500),
});

const createDirectOrderSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.string()
          .pattern(/^[0-9a-fA-F]{24}$/)
          .required()
          .messages({
            "string.pattern.base": "Invalid product ID",
          }),
        quantity: Joi.number().integer().min(1).max(99).required().messages({
          "number.min": "Quantity must be at least 1",
          "number.max": "Maximum quantity is 99",
        }),
        vehicleId: Joi.string()
          .pattern(/^[0-9a-fA-F]{24}$/)
          .allow(null),
      })
    )
    .min(1)
    .required()
    .messages({
      "array.min": "At least one item is required",
    }),
  shippingAddress: shippingAddressSchema.required(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PAYMENT_METHOD))
    .default(PAYMENT_METHOD.CASH_ON_DELIVERY),
  customerNotes: Joi.string().trim().max(500),
});

const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(ORDER_STATUS))
    .required()
    .messages({
      "any.only": "Invalid order status",
      "any.required": "Status is required",
    }),
  note: Joi.string().trim().max(500),
  trackingInfo: Joi.object({
    carrier: Joi.string().trim().max(100),
    trackingNumber: Joi.string().trim().max(100),
    estimatedDelivery: Joi.date(),
  }),
});

const cancelOrderSchema = Joi.object({
  reason: Joi.string().trim().max(500),
});

const orderQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  status: Joi.string().valid(...Object.values(ORDER_STATUS)),
  sortBy: Joi.string().valid("createdAt", "totalAmount", "status").default("createdAt"),
  sortOrder: Joi.string().valid("asc", "desc").default("desc"),
});

const adminOrderQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid(...Object.values(ORDER_STATUS)),
  paymentStatus: Joi.string().valid("pending", "completed", "failed", "refunded"),
  startDate: Joi.date(),
  endDate: Joi.date(),
  search: Joi.string().trim().max(100),
  sortBy: Joi.string()
    .valid("createdAt", "totalAmount", "status", "orderNumber")
    .default("createdAt"),
  sortOrder: Joi.string().valid("asc", "desc").default("desc"),
});

module.exports = {
  createOrderSchema,
  createDirectOrderSchema,
  updateStatusSchema,
  cancelOrderSchema,
  orderQuerySchema,
  adminOrderQuerySchema,
};
