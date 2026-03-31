const mongoose = require("mongoose");
const { REVIEW_STATUS } = require("../utils/constants");

/**
 * Review Schema
 *
 * Design Decisions:
 * - One review per user per product (enforced by compound unique index)
 * - verifiedPurchase flag for credibility (set automatically when order exists)
 * - Moderation status for admin approval workflow
 * - Helpful votes to surface quality reviews
 * - Post-save hook updates Product.reviewStats for denormalized access
 * - Vehicle context stored for "does this part fit?" credibility
 */
const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required"],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      // Links to the purchase for verified reviews
    },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    comment: {
      type: String,
      required: [true, "Review comment is required"],
      trim: true,
      maxlength: 2000,
    },
    // Pros and cons for structured reviews
    pros: [
      {
        type: String,
        trim: true,
        maxlength: 100,
      },
    ],
    cons: [
      {
        type: String,
        trim: true,
        maxlength: 100,
      },
    ],
    // Vehicle this part was used on (for fitment context)
    vehicleUsed: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleCompatibility",
    },
    // Images uploaded with review
    images: [
      {
        url: String,
        caption: String,
      },
    ],
    // Verified purchase (automatically set if order exists)
    verifiedPurchase: {
      type: Boolean,
      default: false,
    },
    // Moderation
    status: {
      type: String,
      enum: Object.values(REVIEW_STATUS),
      default: REVIEW_STATUS.PENDING,
    },
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    moderatedAt: Date,
    moderationNotes: String,
    // Helpfulness voting
    helpfulVotes: {
      type: Number,
      default: 0,
    },
    unhelpfulVotes: {
      type: Number,
      default: 0,
    },
    // Users who voted (to prevent duplicate votes)
    voters: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        vote: {
          type: String,
          enum: ["helpful", "unhelpful"],
        },
      },
    ],
    // Admin response
    adminResponse: {
      comment: String,
      respondedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      respondedAt: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// One review per user per product
reviewSchema.index({ product: 1, user: 1 }, { unique: true });

// For listing reviews by product (approved only, most helpful first)
reviewSchema.index({ product: 1, status: 1, helpfulVotes: -1 });

// For user's review history
reviewSchema.index({ user: 1, createdAt: -1 });

// For admin moderation queue
reviewSchema.index({ status: 1, createdAt: 1 });

// Virtual for helpfulness score
reviewSchema.virtual("helpfulnessScore").get(function () {
  const total = this.helpfulVotes + this.unhelpfulVotes;
  if (total === 0) return 0;
  return Math.round((this.helpfulVotes / total) * 100);
});

// Pre-save: Check if order exists for verified purchase
reviewSchema.pre("save", async function (next) {
  if (this.isNew && this.order) {
    const Order = mongoose.model("Order");
    const order = await Order.findOne({
      _id: this.order,
      user: this.user,
      "items.product": this.product,
      status: "delivered",
    });
    this.verifiedPurchase = !!order;
  }
  next();
});

// Post-save: Update product review stats
reviewSchema.post("save", async function () {
  await this.constructor.updateProductStats(this.product);
});

// Post-remove: Update product review stats
reviewSchema.post("deleteOne", { document: true }, async function () {
  await this.constructor.updateProductStats(this.product);
});

// Static method to update product review statistics
reviewSchema.statics.updateProductStats = async function (productId) {
  const stats = await this.aggregate([
    {
      $match: {
        product: new mongoose.Types.ObjectId(productId),
        status: "approved",
      },
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const Product = mongoose.model("Product");
  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      "reviewStats.averageRating": Math.round(stats[0].averageRating * 10) / 10,
      "reviewStats.reviewCount": stats[0].reviewCount,
    });
  } else {
    await Product.findByIdAndUpdate(productId, {
      "reviewStats.averageRating": 0,
      "reviewStats.reviewCount": 0,
    });
  }
};

// Instance method to add vote
reviewSchema.methods.addVote = async function (userId, voteType) {
  const existingVote = this.voters.find(
    (v) => v.user.toString() === userId.toString()
  );

  if (existingVote) {
    // User already voted - update their vote
    if (existingVote.vote === voteType) {
      return this; // Same vote, no change
    }
    // Change vote
    if (existingVote.vote === "helpful") {
      this.helpfulVotes--;
    } else {
      this.unhelpfulVotes--;
    }
    existingVote.vote = voteType;
  } else {
    this.voters.push({ user: userId, vote: voteType });
  }

  if (voteType === "helpful") {
    this.helpfulVotes++;
  } else {
    this.unhelpfulVotes++;
  }

  return this.save();
};

// Static method to get review summary for a product
reviewSchema.statics.getProductSummary = async function (productId) {
  const [summary, ratingDistribution] = await Promise.all([
    this.aggregate([
      {
        $match: {
          product: new mongoose.Types.ObjectId(productId),
          status: "approved",
        },
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
          verifiedPurchases: {
            $sum: { $cond: ["$verifiedPurchase", 1, 0] },
          },
        },
      },
    ]),
    this.aggregate([
      {
        $match: {
          product: new mongoose.Types.ObjectId(productId),
          status: "approved",
        },
      },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]),
  ]);

  return {
    averageRating: summary[0]?.averageRating || 0,
    totalReviews: summary[0]?.totalReviews || 0,
    verifiedPurchases: summary[0]?.verifiedPurchases || 0,
    ratingDistribution: ratingDistribution.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {}),
  };
};

module.exports = mongoose.model("Review", reviewSchema);
