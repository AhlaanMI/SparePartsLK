const mongoose = require("mongoose");

// Helper to escape regex special characters
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const sparePartSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [3, "Name must be at least 3 characters"],
      maxlength: [200, "Name cannot exceed 200 characters"],
    },
    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true,
      match: [
        /^[A-Z0-9-]+$/,
        "SKU can only contain letters, numbers, and hyphens",
      ],
    },
    brand: {
      type: String,
      required: [true, "Brand is required"],
      trim: true,
      maxlength: 100,
    },
    vehicleBrand: {
      type: String,
      required: [true, "Vehicle brand is required"],
      trim: true,
      maxlength: 50,
      // Examples: Toyota, Honda, Nissan, Suzuki
    },
    vehicleModel: {
      type: String,
      required: [true, "Vehicle model is required"],
      trim: true,
      maxlength: 50,
      // Examples: Corolla, Civic, Sunny, Swift
    },
    vehicleYearRange: {
      from: {
        type: Number,
        required: [true, "Start year is required"],
        min: [1950, "Year must be after 1950"],
        max: [2100, "Year must be before 2100"],
      },
      to: {
        type: Number,
        required: [true, "End year is required"],
        min: [1950, "Year must be after 1950"],
        max: [2100, "Year must be before 2100"],
        validate: {
          validator: function (value) {
            const from =
              this.vehicleYearRange?.from ??
              this.get?.("vehicleYearRange.from");
            if (from === undefined || from === null) {
              return true;
            }
            return value >= from;
          },
          message: "End year must be greater than or equal to start year",
        },
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      min: [0, "Stock cannot be negative"],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "Stock must be a whole number",
      },
    },
    images: {
      type: [String],
      validate: {
        validator: function (arr) {
          return arr.length <= 10;
        },
        message: "Maximum 10 images allowed",
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  },
);

// ============================================
// INDEXES
// ============================================

// 1. Text index for full-text search
// Enables: db.spareparts.find({ $text: { $search: "brake pad toyota" } })
sparePartSchema.index(
  { name: "text", description: "text", brand: "text" },
  { weights: { name: 10, brand: 5, description: 1 } },
);

// 2. Compound index for vehicle-based filtering
// Enables fast queries: "Find parts for Toyota Corolla 2020"
sparePartSchema.index({ vehicleBrand: 1, vehicleModel: 1 });

// 3. Category + stock index for inventory queries
// Enables: "Show in-stock brake parts"
sparePartSchema.index({ category: 1, stock: 1 });

// 4. Price index for sorting and range queries
// Enables: "Parts under Rs. 5000" or "Sort by price"
sparePartSchema.index({ price: 1 });

// 5. Featured products index
// Enables: "Show featured products on homepage"
sparePartSchema.index({ isFeatured: 1, createdAt: -1 });

// 6. SKU unique index (auto-created by unique: true)
// Already defined in schema

// 7. Optimized compound index for vehicle compatibility queries
// Order matters: equality fields first, then range fields
sparePartSchema.index({
  vehicleBrand: 1,
  vehicleModel: 1,
  "vehicleYearRange.from": 1,
  "vehicleYearRange.to": 1,
  stock: 1,
});

// 8. Case-insensitive index for vehicle brand/model (collation)
sparePartSchema.index(
  { vehicleBrand: 1, vehicleModel: 1 },
  { collation: { locale: "en", strength: 2 } },
);

// ============================================
// STATIC METHODS
// ============================================

/**
 * Find compatible parts for a specific vehicle
 * Optimized query using compound index
 *
 * @param {string} vehicleBrand - Vehicle manufacturer (e.g., "Toyota")
 * @param {string} vehicleModel - Vehicle model (e.g., "Corolla")
 * @param {number} year - Vehicle year (e.g., 2020)
 * @param {Object} options - Additional options
 * @returns {Query} Mongoose query object
 */
sparePartSchema.statics.findCompatible = function (
  vehicleBrand,
  vehicleModel,
  year,
  options = {},
) {
  const {
    inStockOnly = true,
    category = null,
    minPrice = null,
    maxPrice = null,
    limit = 50,
    skip = 0,
    sortBy = "name",
    sortOrder = 1,
  } = options;

  // Build optimized query
  const query = {
    vehicleBrand: new RegExp(`^${escapeRegex(vehicleBrand)}$`, "i"),
    vehicleModel: new RegExp(`^${escapeRegex(vehicleModel)}$`, "i"),
    "vehicleYearRange.from": { $lte: year },
    "vehicleYearRange.to": { $gte: year },
  };

  // Optional filters
  if (inStockOnly) {
    query.stock = { $gt: 0 };
  }
  if (category) {
    query.category = category;
  }
  if (minPrice !== null || maxPrice !== null) {
    query.price = {};
    if (minPrice !== null) query.price.$gte = minPrice;
    if (maxPrice !== null) query.price.$lte = maxPrice;
  }

  return this.find(query)
    .sort({ [sortBy]: sortOrder })
    .skip(skip)
    .limit(limit)
    .populate("category", "name slug");
};

// Legacy method for backward compatibility
sparePartSchema.statics.findByVehicle = function (
  vehicleBrand,
  vehicleModel,
  year,
) {
  return this.findCompatible(vehicleBrand, vehicleModel, year);
};

// Search with filters
sparePartSchema.statics.search = function (filters = {}) {
  const query = {};

  if (filters.search) {
    query.$text = { $search: filters.search };
  }
  if (filters.vehicleBrand) {
    query.vehicleBrand = new RegExp(filters.vehicleBrand, "i");
  }
  if (filters.vehicleModel) {
    query.vehicleModel = new RegExp(filters.vehicleModel, "i");
  }
  if (filters.category) {
    query.category = filters.category;
  }
  if (filters.minPrice !== undefined) {
    query.price = { ...query.price, $gte: filters.minPrice };
  }
  if (filters.maxPrice !== undefined) {
    query.price = { ...query.price, $lte: filters.maxPrice };
  }
  if (filters.inStock) {
    query.stock = { $gt: 0 };
  }

  return this.find(query);
};

module.exports = mongoose.model("SparePart", sparePartSchema);
