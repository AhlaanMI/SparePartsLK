const mongoose = require("mongoose");

/**
 * Category Schema
 *
 * Design Decisions:
 * - Self-referencing parent field for hierarchical categories
 *   (e.g., Engine Parts > Filters > Oil Filters)
 * - Slug for SEO-friendly URLs
 * - Image support for category display
 * - isActive flag for soft delete/hide functionality
 * - Product count denormalized for faster category listing
 */
const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      maxlength: 100,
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
      maxlength: 500,
    },
    // Self-referencing for hierarchy
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    // Category level (0 = root, 1 = child, 2 = grandchild, etc.)
    level: {
      type: Number,
      default: 0,
    },
    // Image for category display
    image: {
      url: String,
      alt: String,
    },
    // Icon for UI (e.g., FontAwesome class)
    icon: String,
    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    // Display order
    sortOrder: {
      type: Number,
      default: 0,
    },
    // Denormalized product count
    productCount: {
      type: Number,
      default: 0,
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Generate slug before save
categorySchema.pre("save", async function () {
  if (this.isModified("name") && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  // Set level based on parent
  if (this.parent) {
    const parent = await this.constructor.findById(this.parent);
    this.level = parent ? parent.level + 1 : 0;
  } else {
    this.level = 0;
  }
});

// Virtual for subcategories
categorySchema.virtual("subcategories", {
  ref: "Category",
  localField: "_id",
  foreignField: "parent",
});

// Indexes
categorySchema.index({ parent: 1, isActive: 1 });
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ level: 1, sortOrder: 1 });
categorySchema.index({ isFeatured: 1, isActive: 1 });

// Static method to get category tree
categorySchema.statics.getCategoryTree = async function () {
  const categories = await this.find({ isActive: true })
    .sort("sortOrder")
    .lean();

  const buildTree = (parentId = null) => {
    return categories
      .filter((cat) => {
        const catParent = cat.parent ? cat.parent.toString() : null;
        return catParent === (parentId ? parentId.toString() : null);
      })
      .map((cat) => ({
        ...cat,
        children: buildTree(cat._id),
      }));
  };

  return buildTree();
};

// Static method to get all ancestors of a category
categorySchema.statics.getAncestors = async function (categoryId) {
  const ancestors = [];
  let current = await this.findById(categoryId);

  while (current && current.parent) {
    const parent = await this.findById(current.parent);
    if (parent) {
      ancestors.unshift(parent);
      current = parent;
    } else {
      break;
    }
  }

  return ancestors;
};

// Static method to get all descendants of a category
categorySchema.statics.getDescendants = async function (categoryId) {
  const descendants = [];

  const findChildren = async (parentId) => {
    const children = await this.find({ parent: parentId, isActive: true });
    for (const child of children) {
      descendants.push(child);
      await findChildren(child._id);
    }
  };

  await findChildren(categoryId);
  return descendants;
};

module.exports = mongoose.model("Category", categorySchema);
