const mongoose = require("mongoose");

/**
 * Product Schema
 *
 * Design Decisions:
 * - References VehicleCompatibility (many-to-many) instead of embedding
 *   to avoid data duplication and enable efficient vehicle-based queries
 * - Images stored as array of URLs (external storage recommended)
 * - Pricing includes compareAtPrice for promotional displays
 * - Stock tracking with lowStockThreshold for inventory alerts
 * - Text indexes for full-text search across name, description, partNumber
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    partNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    sku: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    // Pricing
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: 0,
    },
    compareAtPrice: {
      type: Number,
      min: 0,
      // Original price for showing discounts
    },
    costPrice: {
      type: Number,
      min: 0,
      select: false, // Hidden from regular queries for profit margin privacy
    },

    // Stock Management
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    trackInventory: {
      type: Boolean,
      default: true,
    },

    // Categorization
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    brand: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    manufacturer: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    /**
     * Vehicle Compatibility - References to VehicleCompatibility collection
     * Design: Many-to-many relationship using array of ObjectIds
     * This allows:
     * - Same vehicle entry used by multiple products
     * - Efficient "find all parts for vehicle X" queries
     * - Independent vehicle database maintenance
     */
    compatibleVehicles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "VehicleCompatibility",
      },
    ],

    // Media
    images: [
      {
        url: {
          type: String,
          required: true,
        },
        alt: String,
        isPrimary: {
          type: Boolean,
          default: false,
        },
      },
    ],

    // Product Attributes
    specifications: {
      type: Map,
      of: String,
      // Flexible key-value for: weight, dimensions, material, color, etc.
    },
    weight: {
      value: Number,
      unit: {
        type: String,
        enum: ["kg", "g", "lb"],
        default: "kg",
      },
    },
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
      unit: {
        type: String,
        enum: ["cm", "mm", "in"],
        default: "cm",
      },
    },

    // Condition (for Sri Lankan market - new and used parts common)
    condition: {
      type: String,
      enum: ["new", "used", "refurbished"],
      default: "new",
    },
    warranty: {
      duration: Number,
      unit: {
        type: String,
        enum: ["days", "months", "years"],
        default: "months",
      },
      description: String,
    },

    // SEO
    metaTitle: {
      type: String,
      maxlength: 70,
    },
    metaDescription: {
      type: String,
      maxlength: 160,
    },
    tags: [String],

    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },

    // Review Summary (denormalized for performance)
    reviewStats: {
      averageRating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
      },
      reviewCount: {
        type: Number,
        default: 0,
      },
    },

    // Sales tracking
    soldCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Generate slug from name before saving
productSchema.pre("save", function (next) {
  if (this.isModified("name") && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  next();
});

// Virtual for checking if product is in stock
productSchema.virtual("inStock").get(function () {
  return !this.trackInventory || this.stock > 0;
});

// Virtual for checking low stock
productSchema.virtual("isLowStock").get(function () {
  return this.trackInventory && this.stock <= this.lowStockThreshold;
});

// Virtual for discount percentage
productSchema.virtual("discountPercentage").get(function () {
  if (this.compareAtPrice && this.compareAtPrice > this.price) {
    return Math.round(((this.compareAtPrice - this.price) / this.compareAtPrice) * 100);
  }
  return 0;
});

// Indexes for optimized queries
productSchema.index({ name: "text", description: "text", partNumber: "text", tags: "text" });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ price: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ compatibleVehicles: 1 }); // For finding parts by vehicle
productSchema.index({ isActive: 1, isFeatured: 1 });
productSchema.index({ "reviewStats.averageRating": -1 });
productSchema.index({ soldCount: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ slug: 1 }, { unique: true });

// Static method to find products by vehicle
productSchema.statics.findByVehicle = function (vehicleId) {
  return this.find({
    compatibleVehicles: vehicleId,
    isActive: true,
  }).populate("category compatibleVehicles");
};

module.exports = mongoose.model("Product", productSchema);
