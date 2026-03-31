const Joi = require("joi");

/**
 * Validation Schemas for Spare Part API
 *
 * Uses Joi for declarative validation.
 * These schemas are used by the validate middleware.
 */

const createSparePartSchema = Joi.object({
  name: Joi.string().trim().min(3).max(200).required().messages({
    "string.empty": "Product name is required",
    "string.min": "Product name must be at least 3 characters",
    "string.max": "Product name cannot exceed 200 characters",
  }),
  sku: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]+$/)
    .required()
    .messages({
      "string.empty": "SKU is required",
      "string.pattern.base":
        "SKU can only contain letters, numbers, and hyphens",
    }),
  brand: Joi.string().trim().max(100).required().messages({
    "string.empty": "Brand is required",
  }),
  vehicleBrand: Joi.string().trim().max(50).required().messages({
    "string.empty": "Vehicle brand is required",
  }),
  vehicleModel: Joi.string().trim().max(50).required().messages({
    "string.empty": "Vehicle model is required",
  }),
  vehicleYearRange: Joi.object({
    from: Joi.number().integer().min(1950).max(2100).required().messages({
      "number.base": "Start year must be a number",
      "number.min": "Start year must be after 1950",
      "number.max": "Start year must be before 2100",
    }),
    to: Joi.number()
      .integer()
      .min(1950)
      .max(2100)
      .required()
      .custom((value, helpers) => {
        const from = helpers.state.ancestors[0].from;
        if (value < from) {
          return helpers.error("custom.yearRange");
        }
        return value;
      })
      .messages({
        "number.base": "End year must be a number",
        "number.min": "End year must be after 1950",
        "number.max": "End year must be before 2100",
        "custom.yearRange":
          "End year must be greater than or equal to start year",
      }),
  }).required(),
  category: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.empty": "Category is required",
      "string.pattern.base": "Invalid category ID format",
    }),
  price: Joi.number().min(0).required().messages({
    "number.base": "Price must be a number",
    "number.min": "Price cannot be negative",
  }),
  stock: Joi.number().integer().min(0).default(0).messages({
    "number.base": "Stock must be a number",
    "number.integer": "Stock must be a whole number",
    "number.min": "Stock cannot be negative",
  }),
  images: Joi.array().items(Joi.string().uri()).max(10).messages({
    "array.max": "Maximum 10 images allowed",
    "string.uri": "Each image must be a valid URL",
  }),
  description: Joi.string().trim().max(5000).allow("").messages({
    "string.max": "Description cannot exceed 5000 characters",
  }),
  isFeatured: Joi.boolean().default(false),
});

const updateSparePartSchema = Joi.object({
  name: Joi.string().trim().min(3).max(200).messages({
    "string.min": "Product name must be at least 3 characters",
    "string.max": "Product name cannot exceed 200 characters",
  }),
  sku: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]+$/)
    .messages({
      "string.pattern.base":
        "SKU can only contain letters, numbers, and hyphens",
    }),
  brand: Joi.string().trim().max(100),
  vehicleBrand: Joi.string().trim().max(50),
  vehicleModel: Joi.string().trim().max(50),
  vehicleYearRange: Joi.object({
    from: Joi.number().integer().min(1950).max(2100).messages({
      "number.base": "Start year must be a number",
      "number.min": "Start year must be after 1950",
      "number.max": "Start year must be before 2100",
    }),
    to: Joi.number().integer().min(1950).max(2100).messages({
      "number.base": "End year must be a number",
      "number.min": "End year must be after 1950",
      "number.max": "End year must be before 2100",
    }),
  }),
  category: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .messages({
      "string.pattern.base": "Invalid category ID format",
    }),
  price: Joi.number().min(0).messages({
    "number.base": "Price must be a number",
    "number.min": "Price cannot be negative",
  }),
  stock: Joi.number().integer().min(0).messages({
    "number.base": "Stock must be a number",
    "number.integer": "Stock must be a whole number",
    "number.min": "Stock cannot be negative",
  }),
  images: Joi.array().items(Joi.string().uri()).max(10).messages({
    "array.max": "Maximum 10 images allowed",
    "string.uri": "Each image must be a valid URL",
  }),
  description: Joi.string().trim().max(5000).allow("").messages({
    "string.max": "Description cannot exceed 5000 characters",
  }),
  isFeatured: Joi.boolean(),
})
  .min(1)
  .messages({
    "object.min": "At least one field is required for update",
  });

const updateStockSchema = Joi.object({
  quantity: Joi.number().integer().required().messages({
    "number.base": "Quantity must be a number",
    "number.integer": "Quantity must be a whole number",
    "any.required": "Quantity is required",
  }),
});

const compatibilitySearchSchema = Joi.object({
  vehicleBrand: Joi.string().trim().max(50).required().messages({
    "string.empty": "Vehicle brand is required",
    "any.required": "Vehicle brand is required",
  }),
  vehicleModel: Joi.string().trim().max(50).required().messages({
    "string.empty": "Vehicle model is required",
    "any.required": "Vehicle model is required",
  }),
  vehicleYear: Joi.number().integer().min(1950).max(2100).required().messages({
    "number.base": "Vehicle year must be a number",
    "number.min": "Vehicle year must be after 1950",
    "number.max": "Vehicle year must be before 2100",
    "any.required": "Vehicle year is required",
  }),
});

const compatibilityQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  inStockOnly: Joi.boolean().default(true),
  sortBy: Joi.string()
    .valid("name", "price", "stock", "createdAt")
    .default("name"),
  sortOrder: Joi.string().valid("asc", "desc").default("asc"),
});

const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().trim().max(100),
  vehicleBrand: Joi.string().trim().max(50),
  vehicleModel: Joi.string().trim().max(50),
  vehicleYear: Joi.number().integer().min(1950).max(2100),
  category: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
  brand: Joi.string().trim().max(100),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  inStock: Joi.string().valid("true", "false"),
  isFeatured: Joi.string().valid("true", "false"),
  sortBy: Joi.string()
    .valid("createdAt", "price", "name", "stock")
    .default("createdAt"),
  sortOrder: Joi.string().valid("asc", "desc").default("desc"),
});

module.exports = {
  createSparePartSchema,
  updateSparePartSchema,
  updateStockSchema,
  querySchema,
  compatibilitySearchSchema,
  compatibilityQuerySchema,
};
