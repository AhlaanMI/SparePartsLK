const mongoose = require("mongoose");

/**
 * Cart Schema
 *
 * Design Decisions:
 * - One cart per user (enforced by unique index on user field)
 * - Cart items embedded for atomic operations and single-query retrieval
 * - Price snapshot stored at add-time to track price changes
 * - Session-based carts supported for guest users via sessionId
 * - Auto-expiry for abandoned carts (configurable TTL index)
 */
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
      default: 1,
    },
    // Price at time of adding to cart (for price change tracking)
    priceAtAdd: {
      type: Number,
      required: true,
    },
    // Selected vehicle compatibility (if applicable)
    selectedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VehicleCompatibility",
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    // For authenticated users
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      sparse: true,
    },
    // For guest users (session-based cart)
    sessionId: {
      type: String,
      sparse: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
    // Coupon/discount tracking
    couponCode: {
      type: String,
      trim: true,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Notes for the order
    notes: {
      type: String,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for calculating subtotal
cartSchema.virtual("subtotal").get(function () {
  return this.items.reduce((total, item) => {
    return total + item.priceAtAdd * item.quantity;
  }, 0);
});

// Virtual for total items count
cartSchema.virtual("totalItems").get(function () {
  return this.items.reduce((count, item) => count + item.quantity, 0);
});

// Virtual for total after discount
cartSchema.virtual("total").get(function () {
  return Math.max(0, this.subtotal - this.discountAmount);
});

// Ensure one cart per user (authenticated) or session (guest)
cartSchema.index({ user: 1 }, { unique: true, sparse: true });
cartSchema.index({ sessionId: 1 }, { unique: true, sparse: true });

// TTL index for abandoned cart cleanup (e.g., 30 days)
// Only applies to guest carts without user
cartSchema.index(
  { updatedAt: 1 },
  {
    expireAfterSeconds: 30 * 24 * 60 * 60, // 30 days
    partialFilterExpression: { user: { $exists: false } },
  }
);

// Instance method to add item to cart
cartSchema.methods.addItem = function (productId, quantity, price, vehicleId = null) {
  const existingItem = this.items.find(
    (item) => item.product.toString() === productId.toString()
  );

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    this.items.push({
      product: productId,
      quantity,
      priceAtAdd: price,
      selectedVehicle: vehicleId,
    });
  }
  return this;
};

// Instance method to update item quantity
cartSchema.methods.updateItemQuantity = function (productId, quantity) {
  const item = this.items.find(
    (item) => item.product.toString() === productId.toString()
  );

  if (item) {
    if (quantity <= 0) {
      this.items = this.items.filter(
        (item) => item.product.toString() !== productId.toString()
      );
    } else {
      item.quantity = quantity;
    }
  }
  return this;
};

// Instance method to remove item
cartSchema.methods.removeItem = function (productId) {
  this.items = this.items.filter(
    (item) => item.product.toString() !== productId.toString()
  );
  return this;
};

// Instance method to clear cart
cartSchema.methods.clearCart = function () {
  this.items = [];
  this.couponCode = undefined;
  this.discountAmount = 0;
  return this;
};

// Static method to get or create cart for user
cartSchema.statics.getOrCreateForUser = async function (userId) {
  let cart = await this.findOne({ user: userId });
  if (!cart) {
    cart = new this({ user: userId });
    await cart.save();
  }
  return cart;
};

// Static method to merge guest cart into user cart
cartSchema.statics.mergeGuestCart = async function (userId, sessionId) {
  const [userCart, guestCart] = await Promise.all([
    this.findOne({ user: userId }),
    this.findOne({ sessionId }),
  ]);

  if (!guestCart || guestCart.items.length === 0) {
    return userCart || new this({ user: userId });
  }

  if (!userCart) {
    // Transfer guest cart to user
    guestCart.user = userId;
    guestCart.sessionId = undefined;
    return guestCart.save();
  }

  // Merge items from guest cart into user cart
  for (const guestItem of guestCart.items) {
    userCart.addItem(
      guestItem.product,
      guestItem.quantity,
      guestItem.priceAtAdd,
      guestItem.selectedVehicle
    );
  }

  // Delete guest cart and save user cart
  await guestCart.deleteOne();
  return userCart.save();
};

module.exports = mongoose.model("Cart", cartSchema);
